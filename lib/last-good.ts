import { getCache } from "@vercel/functions";
import type { RawItem, Source } from "./types.ts";

// The default of 500 ms loses copies while a build saves all of them at once.
process.env.RUNTIME_CACHE_TIMEOUT ??= "3000";

const TTL_SECONDS = 24 * 3600;
/** Saving on every refresh would be wasteful: a copy half an hour older is just as useful. */
const SAVE_EVERY_MS = 30 * 60_000;

interface Snapshot {
  items: RawItem[];
  savedAt: number;
}

const lastSaved = new Map<string, number>();

// On the Hobby plan every project of the team shares the cache, hence the namespace.
// Outside Vercel it lives in memory.
const store = () => getCache({ namespace: "news-feeds-v1" });

async function save(source: Source, items: RawItem[], now: number): Promise<void> {
  if (items.length === 0 || now - (lastSaved.get(source.url) ?? 0) < SAVE_EVERY_MS) return;
  lastSaved.set(source.url, now);
  const snapshot: Snapshot = { items, savedAt: now };
  await store().set(source.url, snapshot, { ttl: TTL_SECONDS, name: source.name });
}

async function read(source: Source, now: number): Promise<Snapshot | undefined> {
  const snapshot = (await store().get(source.url)) as Snapshot | null | undefined;
  const usable = Array.isArray(snapshot?.items) && now - snapshot.savedAt < TTL_SECONDS * 1000;
  return usable ? snapshot : undefined;
}

export interface SourceResult {
  items: RawItem[];
  /** Set when the source failed and these items come from the saved copy. */
  savedAt?: number;
}

/** Uses the last good response of a source when it fails. Cache problems never reach the caller. */
export async function withLastGood(
  source: Source,
  load: (source: Source) => Promise<RawItem[]>,
  now = Date.now(),
): Promise<SourceResult> {
  let items: RawItem[];
  try {
    items = await load(source);
  } catch (error) {
    const snapshot = await read(source, now).catch(() => undefined);
    if (!snapshot) throw error;
    console.warn(`[feeds] ${source.name}: ${String(error)}, using the copy saved at ${new Date(snapshot.savedAt).toISOString()}`);
    return snapshot;
  }
  await save(source, items, now).catch((error: unknown) => {
    console.warn(`[feeds] ${source.name}: could not save a copy: ${String(error)}`);
  });
  return { items };
}
