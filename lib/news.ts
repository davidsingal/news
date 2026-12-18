import { fetchHackerNews } from "./hacker-news.ts";
import { withLastGood } from "./last-good.ts";
import { parseFeed } from "./parse.ts";
import { limitPerSource, mergeStories, pickHighlights, toArticles } from "./rank.ts";
import { SECTIONS } from "./sections.ts";
import type { Article, RawItem, Section, Source } from "./types.ts";

export const FEED_REVALIDATE_SECONDS = 900;
const FEED_TIMEOUT_MS = 6_000;

async function request(url: string): Promise<Response> {
  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; PersonalNewsReader/1.0)",
      Accept: "application/rss+xml, application/atom+xml, application/xml;q=0.9, */*;q=0.8",
    },
    signal: AbortSignal.timeout(FEED_TIMEOUT_MS),
    next: { revalidate: FEED_REVALIDATE_SECONDS },
  } as RequestInit);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response;
}

export async function fetchFeed(source: Source): Promise<RawItem[]> {
  if (source.hackerNews) return fetchHackerNews(async (url) => (await request(url)).json());
  return parseFeed(await (await request(source.url)).text(), source.url);
}

export interface SectionNews {
  section: Section;
  articles: Article[];
  failedSources: string[];
  /** Sources that failed but still show the last copy saved. */
  savedSources: string[];
}

/** A broken source never breaks the page: it is logged and reported in the footer. */
export async function getSectionNews(section: Section): Promise<SectionNews> {
  const now = Date.now();
  const results = await Promise.allSettled(section.sources.map((source) => withLastGood(source, fetchFeed, now)));
  const failedSources: string[] = [];
  const savedSources: string[] = [];
  const articles = results.flatMap((result, index) => {
    const source = section.sources[index]!;
    if (result.status === "fulfilled") {
      if (result.value.savedAt) savedSources.push(source.name);
      return toArticles(result.value.items, source, section, now);
    }
    console.error(`[feeds] ${section.id}/${source.name}: ${String(result.reason)}`);
    failedSources.push(source.name);
    return [];
  });
  return {
    section,
    articles: limitPerSource(mergeStories(articles), section.maxPerSource),
    failedSources,
    savedSources,
  };
}

/** Throwing during revalidation makes Next.js keep serving the last good page. */
export function assertNotEmpty(total: number): void {
  if (total === 0 && process.env.NEXT_PHASE !== "phase-production-build") {
    throw new Error("No source returned news");
  }
}

export async function getFrontPage() {
  const sections = await Promise.all(SECTIONS.map(getSectionNews));
  assertNotEmpty(sections.reduce((total, { articles }) => total + articles.length, 0));
  const highlights = pickHighlights(sections.map(({ articles }) => articles));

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
  };
}
