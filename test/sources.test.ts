import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchHackerNews, toRawItems } from "../lib/hacker-news.ts";
import { withLastGood } from "../lib/last-good.ts";
import type { RawItem } from "../lib/types.ts";

const HOUR = 3_600_000;
const NOW = Date.UTC(2026, 11, 18, 12);
const items: RawItem[] = [{ title: "T", url: "https://example.com/a", publishedAt: NOW }];
const ok = async () => items;
const broken = async (): Promise<RawItem[]> => {
  throw new Error("HTTP 403");
};
const source = (id: string) => ({ name: id, url: `https://example.com/${id}` });

describe("withLastGood", () => {
  beforeEach(() => void vi.spyOn(console, "warn").mockImplementation(() => {}));

  it("uses the saved copy when the source fails", async () => {
    expect(await withLastGood(source("a"), ok, NOW)).toEqual({ items });
    expect(await withLastGood(source("a"), broken, NOW + HOUR)).toEqual({ items, savedAt: NOW });
  });

  it("fails when there is no copy or it is older than a day", async () => {
    await expect(withLastGood(source("b"), broken, NOW)).rejects.toThrow("HTTP 403");
    await withLastGood(source("c"), ok, NOW);
    await expect(withLastGood(source("c"), broken, NOW + 25 * HOUR)).rejects.toThrow("HTTP 403");
  });

  it("does not replace a good copy with an empty response", async () => {
    await withLastGood(source("d"), ok, NOW);
    await withLastGood(source("d"), async () => [], NOW + HOUR);
    expect((await withLastGood(source("d"), broken, NOW + HOUR)).items).toEqual(items);
  });
});

describe("Hacker News", () => {
  const story = { id: 1, type: "story", title: "Top", url: "https://example.com/", time: 20, score: 500 };

  it("links posts without a url to the discussion and drops what is not a popular story", () => {
    expect(
      toRawItems([
        story,
        { ...story, id: 2, title: "Ask HN: &amp; why?", url: undefined },
        { ...story, id: 3, score: 149 },
        { ...story, id: 4, type: "job" },
        { ...story, id: 5, url: "javascript:alert(1)" },
        null,
      ]),
    ).toEqual([
      { title: "Top", url: "https://example.com/", publishedAt: 20_000 },
      { title: "Ask HN: & why?", url: "https://news.ycombinator.com/item?id=2", publishedAt: 20_000 },
    ]);
  });

  it("survives a story that fails, but not all of them", async () => {
    const api = (broken: number[]) => async (url: string) => {
      if (url.endsWith("beststories.json")) return [1, 2];
      const id = Number(/(\d+)\.json$/.exec(url)![1]);
      if (broken.includes(id)) throw new Error("HTTP 500");
      return { ...story, id };
    };
    expect(await fetchHackerNews(api([1]))).toHaveLength(1);
    await expect(fetchHackerNews(api([1, 2]))).rejects.toThrow();
  });
});
