import { plainText, safeUrl } from "./parse.ts";
import type { RawItem } from "./types.ts";

const API = "https://hacker-news.firebaseio.com/v0";
const MIN_POINTS = 150;
const MAX_STORIES = 40;

interface Story {
  id: number;
  type?: string;
  title?: string;
  url?: string;
  time?: number;
  score?: number;
  dead?: boolean;
  deleted?: boolean;
}

export function toRawItems(stories: (Story | null)[]): RawItem[] {
  return stories.flatMap((story) => {
    if (!story || story.type !== "story" || story.dead || story.deleted) return [];
    if (!story.title || !story.time || (story.score ?? 0) < MIN_POINTS) return [];
    // "Ask HN" and similar posts have no link of their own.
    const url = safeUrl(story.url || `https://news.ycombinator.com/item?id=${story.id}`);
    return url ? [{ title: plainText(story.title), url, publishedAt: story.time * 1000 }] : [];
  });
}

/** Official API: a ranked list of ids and then one small request per story. */
export async function fetchHackerNews(getJson: (url: string) => Promise<unknown>): Promise<RawItem[]> {
  const ids = await getJson(`${API}/beststories.json`);
  if (!Array.isArray(ids)) throw new Error("Unexpected Hacker News response");
  const results = await Promise.allSettled(ids.slice(0, MAX_STORIES).map((id) => getJson(`${API}/item/${Number(id)}.json`)));
  const stories = results.flatMap((result) => (result.status === "fulfilled" ? [result.value as Story | null] : []));
  if (stories.length === 0) throw new Error("No Hacker News story could be read");
  return toRawItems(stories);
}
