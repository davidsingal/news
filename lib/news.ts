import { type ImageSizes, shouldResize } from "./images.ts";
import { type Candidate, dropRepeatedAcrossSections, selectCandidates, storyKeys } from "./judgement.ts";
import { coverageFactor, limitPerSource, MAX_SECTION_STORIES, mergeStories, pickHighlights, toArticles } from "./rank.ts";
import { SECTIONS } from "./sections.ts";
import { getSnapshot, type Snapshot } from "./snapshot.ts";
import { addTexts, type PendingStory, selectPending } from "./texts.ts";
import type { Article, Section } from "./types.ts";

export interface SectionNews {
  section: Section;
  articles: Article[];
  failedSources: string[];
  /** Sources that failed but still show their previous items. */
  savedSources: string[];
  /** When the sources were read. */
  refreshedAt: number;
}

/** The first story opens its page. */
function markHeavyImages(articles: Article[], sizes?: ImageSizes): Article[] {
  return articles.map((article, index) => ({
    ...article,
    resizeImage: article.image ? shouldResize(article.image, sizes, { lead: index === 0 }) : false,
  }));
}

type Unlimited = Omit<SectionNews, "refreshedAt">;

function mergeSection(section: Section, { refreshedAt, sources, judgement }: Snapshot): Unlimited {
  const failedSources: string[] = [];
  const savedSources: string[] = [];
  const articles = section.sources.flatMap((source) => {
    const saved = sources[source.url];
    if (!saved) {
      failedSources.push(source.name);
      return [];
    }
    if (saved.fetchedAt < refreshedAt) savedSources.push(source.name);
    return toArticles(saved.items, source, section, refreshedAt, judgement?.kinds);
  });
  const keys = judgement ? storyKeys(judgement) : undefined;
  return { section, articles: mergeStories(articles, keys), failedSources, savedSources };
}

/**
 * Ages count from the refresh, so every page shows the same order until the next one.
 * Sections are built together because a story appears in only one of them.
 */
export function buildNews(sections: Section[], snapshot: Snapshot): SectionNews[] {
  const merged = sections.map((section) => mergeSection(section, snapshot));
  const articles = dropRepeatedAcrossSections(merged.map((news) => news.articles), coverageFactor);
  return merged.map((news, index) => ({
    ...news,
    articles: addTexts(
      markHeavyImages(limitPerSource(articles[index]!, news.section.maxPerSource), snapshot.imageSizes),
      snapshot.texts,
    ),
    refreshedAt: snapshot.refreshedAt,
  }));
}

export async function getSectionNews(section: Section): Promise<SectionNews> {
  const snapshot = await getSnapshot(section.sources);
  // Read live, a snapshot has the sources of this section only, and nothing judged.
  return buildNews(snapshot.judgement ? SECTIONS : [section], snapshot).find((news) => news.section === section)!;
}

/** Every item that a page could use, by URL. */
export function knownItems({ refreshedAt, sources }: Snapshot): Map<string, Article> {
  const items = SECTIONS.flatMap((section) =>
    section.sources.flatMap((source) => toArticles(sources[source.url]?.items ?? [], source, section, refreshedAt)),
  );
  // Two sources can link to the same page: the one with a summary wins, because the texts are checked against it.
  const known = new Map<string, Article>();
  for (const item of items) if (!known.has(item.url) || (!known.get(item.url)!.excerpt && item.excerpt)) known.set(item.url, item);
  return known;
}

export const getCandidates = (snapshot: Snapshot): Candidate[] =>
  selectCandidates(buildNews(SECTIONS, snapshot).map(({ articles }) => articles), snapshot.judgement);

export const getPending = (snapshot: Snapshot): PendingStory[] =>
  selectPending(
    buildNews(SECTIONS, snapshot).flatMap(({ articles }) => articles.slice(0, MAX_SECTION_STORIES)),
    snapshot.texts,
  );

/** Throwing during revalidation makes Next.js keep serving the last good page. */
export function assertNotEmpty(total: number): void {
  if (total === 0 && process.env.NEXT_PHASE !== "phase-production-build") {
    throw new Error("No source returned news");
  }
}

/** The photos that the pages can show, which are the only ones worth measuring. */
export function shownImages(snapshot: Snapshot): string[] {
  const sections = buildNews(SECTIONS, snapshot).map(({ articles }) => articles);
  return [...pickHighlights(sections), ...sections.flatMap((articles) => articles.slice(0, MAX_SECTION_STORIES))].flatMap(
    ({ image }) => image ?? [],
  );
}

export async function getFrontPage() {
  const snapshot = await getSnapshot(SECTIONS.flatMap(({ sources }) => sources));
  const sections = buildNews(SECTIONS, snapshot);
  assertNotEmpty(sections.reduce((total, { articles }) => total + articles.length, 0));
  const highlights = markHeavyImages(pickHighlights(sections.map(({ articles }) => articles)), snapshot.imageSizes);

  // Nothing appears twice on the front page.
  const shown = new Set(highlights.map(({ url }) => url));
  const rest = sections.map((news) => ({
    ...news,
    articles: news.articles.filter(({ url }) => !shown.has(url) && shown.add(url)),
  }));
  return {
    highlights,
    sections: rest,
    failedSources: [...new Set(sections.flatMap((s) => s.failedSources))],
    savedSources: [...new Set(sections.flatMap((s) => s.savedSources))],
    refreshedAt: snapshot.refreshedAt,
  };
}
