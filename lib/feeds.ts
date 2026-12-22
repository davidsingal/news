import { fetchHackerNews } from "./hacker-news.ts";
import { parseFeed } from "./parse.ts";
import type { RawItem, Source } from "./types.ts";

export interface FetchOptions {
  /** Skips the Next.js cache. Only for route handlers and scripts: it would make a page dynamic. */
  fresh?: boolean;
}

const PAGE_CACHE_SECONDS = 900;
const PAGE_TIMEOUT_MS = 6_000;
/** Nobody waits for the scheduled refresh, so slow sources get more time. */
const REFRESH_TIMEOUT_MS = 15_000;

async function request(url: string, { fresh }: FetchOptions): Promise<Response> {
  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; PersonalNewsReader/1.0)",
      Accept: "application/rss+xml, application/atom+xml, application/xml;q=0.9, */*;q=0.8",
    },
    signal: AbortSignal.timeout(fresh ? REFRESH_TIMEOUT_MS : PAGE_TIMEOUT_MS),
    ...(fresh ? { cache: "no-store" } : { next: { revalidate: PAGE_CACHE_SECONDS } }),
  } as RequestInit);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response;
}

export async function fetchFeed(source: Source, options: FetchOptions = {}): Promise<RawItem[]> {
  if (source.hackerNews) return fetchHackerNews(async (url) => (await request(url, options)).json());
  return parseFeed(await (await request(source.url, options)).text(), source.url);
}
