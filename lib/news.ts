import { type ImageSizes, shouldResize } from "./images.ts";
import { limitPerSource, MAX_SECTION_STORIES, mergeStories, pickHighlights, toArticles } from "./rank.ts";
import { SECTIONS } from "./sections.ts";
import { getSnapshot, type Snapshot } from "./snapshot.ts";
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

/** Ages count from the refresh, so every page shows the same order until the next one. */
export function buildSectionNews(section: Section, { refreshedAt, sources, imageSizes }: Snapshot): SectionNews {
  const failedSources: string[] = [];
  const savedSources: string[] = [];
  const articles = section.sources.flatMap((source) => {
    const saved = sources[source.url];
    if (!saved) {
      failedSources.push(source.name);
      return [];
    }
    if (saved.fetchedAt < refreshedAt) savedSources.push(source.name);
    return toArticles(saved.items, source, section, refreshedAt);
  });
  return {
    section,
    articles: markHeavyImages(limitPerSource(mergeStories(articles), section.maxPerSource), imageSizes),
    failedSources,
    savedSources,
    refreshedAt,
  };
}

export async function getSectionNews(section: Section): Promise<SectionNews> {
  return buildSectionNews(section, await getSnapshot(section.sources));
}

/** Throwing during revalidation makes Next.js keep serving the last good page. */
export function assertNotEmpty(total: number): void {
  if (total === 0 && process.env.NEXT_PHASE !== "phase-production-build") {
    throw new Error("No source returned news");
  }
}

/** The photos that the pages can show, which are the only ones worth measuring. */
export function shownImages(snapshot: Snapshot): string[] {
  const sections = SECTIONS.map((section) => buildSectionNews(section, snapshot).articles);
  return [...pickHighlights(sections), ...sections.flatMap((articles) => articles.slice(0, MAX_SECTION_STORIES))].flatMap(
    ({ image }) => image ?? [],
  );
}

export async function getFrontPage() {
  const snapshot = await getSnapshot(SECTIONS.flatMap(({ sources }) => sources));
  const sections = SECTIONS.map((section) => buildSectionNews(section, snapshot));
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
