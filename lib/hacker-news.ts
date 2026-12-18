import { plainText, safeUrl } from "./parse.ts";
import type { RawItem } from "./types.ts";

const API = "https://hn.algolia.com/api/v1/search";
const MIN_POINTS = 150;
const WINDOW_HOURS = 72;
const HOUR = 3_600;

/** The most voted stories come first. The time is rounded so that the request can be cached. */
export function hackerNewsUrl(now: number): string {
  const since = (Math.floor(now / 1000 / HOUR) - WINDOW_HOURS) * HOUR;
  const params = new URLSearchParams({
    tags: "story",
    numericFilters: `points>=${MIN_POINTS},created_at_i>${since}`,
    hitsPerPage: "40",
  });
  return `${API}?${params}`;
}

export function parseHackerNews(json: string): RawItem[] {
  const { hits } = JSON.parse(json) as {
    hits?: { title?: string; url?: string; objectID?: string; created_at_i?: number; points?: number }[];
  };
  if (!Array.isArray(hits)) throw new Error("Unexpected Hacker News response");
  return hits
    .toSorted((a, b) => (b.points ?? 0) - (a.points ?? 0))
    .flatMap(({ title, url, objectID, created_at_i }) => {
      // "Ask HN" and similar posts have no link of their own.
      const link = safeUrl(url || `https://news.ycombinator.com/item?id=${objectID}`);
      return title && link && created_at_i ? [{ title: plainText(title), url: link, publishedAt: created_at_i * 1000 }] : [];
    });
}
