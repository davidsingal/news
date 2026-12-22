import { fetchFeed } from "./feeds.ts";
import { measureImages, unlistedHosts } from "./images.ts";
import { shownImages } from "./news.ts";
import { SECTIONS } from "./sections.ts";
import { assertCanWrite, buildSnapshot, readSnapshot, writeSnapshot } from "./snapshot.ts";

/** Reads every source and saves the result. When it throws, the previous snapshot stays as it was. */
export async function refreshSnapshot(): Promise<{ sources: number; answered: number }> {
  assertCanWrite();
  const sources = SECTIONS.flatMap((section) => section.sources);
  const previous = await readSnapshot();
  const snapshot = await buildSnapshot(sources, (source) => fetchFeed(source, { fresh: true }), previous);
  snapshot.imageSizes = await measureImages(shownImages(snapshot), previous?.imageSizes);
  const hosts = unlistedHosts(snapshot.imageSizes);
  if (hosts.length > 0) console.warn(`[images] large photos from servers not in the list: ${hosts.join(", ")}`);
  await writeSnapshot(snapshot);
  const answered = Object.values(snapshot.sources).filter(({ fetchedAt }) => fetchedAt === snapshot.refreshedAt);
  return { sources: sources.length, answered: answered.length };
}
