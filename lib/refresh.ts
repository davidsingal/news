import { hasExchange, readExchange, writeExchange } from "./exchange.ts";
import { fetchFeed } from "./feeds.ts";
import { measureImages, unlistedHosts } from "./images.ts";
import { joinJudgements, readJudgement } from "./judgement.ts";
import { knownItems, shownImages } from "./news.ts";
import { SECTIONS } from "./sections.ts";
import { assertCanWrite, buildSnapshot, readSnapshot, type Snapshot, writeSnapshot } from "./snapshot.ts";
import { checkTexts, joinTexts } from "./texts.ts";

async function measureShownImages(snapshot: Snapshot, previous: Snapshot | undefined): Promise<void> {
  snapshot.imageSizes = await measureImages(shownImages(snapshot), previous?.imageSizes);
  const hosts = unlistedHosts(snapshot.imageSizes);
  if (hosts.length > 0) console.warn(`[images] large photos from servers not in the list: ${hosts.join(", ")}`);
}

/** Reads every source and saves the result. When it throws, the previous snapshot stays as it was. */
export async function refreshSnapshot(): Promise<{ sources: number; answered: number }> {
  assertCanWrite();
  const sources = SECTIONS.flatMap((section) => section.sources);
  const previous = await readSnapshot();
  const snapshot = await buildSnapshot(sources, (source) => fetchFeed(source, { fresh: true }), previous);
  if (previous?.judgement) {
    const known = knownItems(snapshot);
    snapshot.judgement = joinJudgements(previous.judgement, { groups: [], kinds: {} }, known);
    snapshot.texts = joinTexts(previous.texts, [], known);
  }
  await measureShownImages(snapshot, previous);
  await writeSnapshot(snapshot);
  if (hasExchange()) {
    // The news are already saved: without this copy they only miss the judgement and the texts.
    await writeExchange("news.json", snapshot).catch((error: unknown) => console.warn(`[stories] ${String(error)}`));
  }
  const answered = Object.values(snapshot.sources).filter(({ fetchedAt }) => fetchedAt === snapshot.refreshedAt);
  return { sources: sources.length, answered: answered.length };
}

interface Published {
  groups: number;
  kinds: number;
  texts: number;
  problems: string[];
}

/** Adds what the scheduled task of Claude decided and wrote. Returns `undefined` when there is nothing for this snapshot. */
export async function publishAnswer(): Promise<Published | undefined> {
  assertCanWrite();
  if (!hasExchange()) return undefined;
  const [snapshot, answer] = await Promise.all([readSnapshot(), readExchange("answer.json")]);
  if (!snapshot || answer?.refreshedAt !== snapshot.refreshedAt) return undefined;
  const known = knownItems(snapshot);
  const { judgement, problems } = readJudgement(answer.judgement, known);
  const written = checkTexts(answer.texts, known);
  const next: Snapshot = {
    ...snapshot,
    judgement: joinJudgements(snapshot.judgement, judgement, known),
    texts: joinTexts(snapshot.texts, written.texts, known),
  };
  await measureShownImages(next, snapshot);
  await writeSnapshot(next);
  return {
    groups: judgement.groups.length,
    kinds: Object.keys(judgement.kinds).length,
    texts: written.texts.length,
    problems: [...problems, ...written.problems],
  };
}
