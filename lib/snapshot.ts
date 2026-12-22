import { BlobNotFoundError, get, put } from "@vercel/blob";
import { fetchFeed } from "./feeds.ts";
import { SECTIONS } from "./sections.ts";
import type { RawItem, Source } from "./types.ts";

/** A source that fails keeps its previous items for this long. */
const KEEP_MS = 48 * 3_600_000;

export interface SourceItems {
  items: RawItem[];
  /** Last time the source answered. */
  fetchedAt: number;
}

/** Everything the pages need, before ranking, so that changing weights does not need the feeds. */
export interface Snapshot {
  refreshedAt: number;
  /** By source URL. A source is missing when it failed and had nothing recent saved. */
  sources: Record<string, SourceItems>;
}

type Load = (source: Source) => Promise<RawItem[]>;

/** Reads the sources and fills the gaps with the previous snapshot. Throws when all of them fail. */
export async function buildSnapshot(
  sources: Source[],
  load: Load,
  previous: Snapshot | undefined,
  now = Date.now(),
): Promise<Snapshot> {
  const results = await Promise.allSettled(sources.map(load));
  if (results.every(({ status }) => status === "rejected")) throw new Error("No source answered");
  const snapshot: Snapshot = { refreshedAt: now, sources: {} };
  results.forEach((result, index) => {
    const { name, url } = sources[index]!;
    const saved = previous?.sources[url];
    const usable = saved && now - saved.fetchedAt < KEEP_MS ? saved : undefined;
    if (result.status === "fulfilled") {
      // An empty answer is usually a hiccup. Old items still expire with the age limit of the section.
      const items = result.value.length > 0 ? result.value : (usable?.items ?? []);
      snapshot.sources[url] = { items, fetchedAt: now };
      return;
    }
    console.warn(`[feeds] ${name}: ${String(result.reason)}${usable ? ", keeping its previous items" : ""}`);
    if (usable) snapshot.sources[url] = usable;
  });
  return snapshot;
}

/** `SNAPSHOT_PATH` lets a test deployment work on a file of its own. */
const path = () => process.env.SNAPSHOT_PATH || "snapshot.json";

/** Only connected deployments have a store: elsewhere the feeds are read live. */
const hasStore = () => Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);

export function parseSnapshot(json: string): Snapshot | undefined {
  try {
    const value = JSON.parse(json) as Partial<Snapshot> | null;
    return typeof value?.refreshedAt === "number" && value.sources ? (value as Snapshot) : undefined;
  } catch {
    return undefined;
  }
}

async function readSnapshot(): Promise<Snapshot | undefined> {
  if (!hasStore()) return undefined;
  try {
    const blob = await get(path(), { access: "private", useCache: false });
    return blob?.stream ? parseSnapshot(await new Response(blob.stream).text()) : undefined;
  } catch (error) {
    if (error instanceof BlobNotFoundError) return undefined;
    throw error;
  }
}

/** What a page shows. Without a snapshot it reads the feeds, cached by Next.js. */
export async function getSnapshot(sources: Source[]): Promise<Snapshot> {
  const live = () => buildSnapshot(sources, (source) => fetchFeed(source), undefined);
  // When this throws a visit keeps the page already cached, but a build has nothing to fall back to.
  if (process.env.NEXT_PHASE !== "phase-production-build") return (await readSnapshot()) ?? live();
  try {
    return (await readSnapshot().catch(warn)) || (await live());
  } catch (error) {
    warn(error);
    return { refreshedAt: Date.now(), sources: {} };
  }
}

const warn = (error: unknown) => console.warn(`[snapshot] ${String(error)}`);

/** Reads every source and saves the result. When it throws, the previous snapshot stays as it was. */
export async function refreshSnapshot(): Promise<{ sources: number; answered: number }> {
  if (process.env.VERCEL_ENV !== "production" && !process.env.SNAPSHOT_PATH) {
    throw new Error("Only production can replace its snapshot");
  }
  const sources = SECTIONS.flatMap((section) => section.sources);
  const snapshot = await buildSnapshot(sources, (source) => fetchFeed(source, { fresh: true }), await readSnapshot());
  await put(path(), JSON.stringify(snapshot), {
    access: "private",
    allowOverwrite: true,
    contentType: "application/json",
  });
  const answered = Object.values(snapshot.sources).filter(({ fetchedAt }) => fetchedAt === snapshot.refreshedAt);
  return { sources: sources.length, answered: answered.length };
}
