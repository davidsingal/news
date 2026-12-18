import { beforeEach, describe, expect, it, vi } from "vitest";
import { hackerNewsUrl, parseHackerNews } from "../lib/hacker-news.ts";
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
  it("asks for the same address during an hour", () => {
    expect(hackerNewsUrl(NOW)).toBe(hackerNewsUrl(NOW + HOUR - 1));
    expect(new URL(hackerNewsUrl(NOW)).searchParams.get("numericFilters")).toBe(
      `points>=150,created_at_i>${(NOW - 72 * HOUR) / 1000}`,
    );
  });

  it("sorts by votes and links posts without a url to the discussion", () => {
    const hits = [
      { title: "Ask HN: &amp; why?", objectID: "1", created_at_i: 10, points: 200 },
      { title: "Top", url: "https://example.com/", objectID: "2", created_at_i: 20, points: 500 },
      { title: "Unsafe", url: "javascript:alert(1)", objectID: "3", created_at_i: 30, points: 900 },
    ];
    expect(parseHackerNews(JSON.stringify({ hits }))).toEqual([
      { title: "Top", url: "https://example.com/", publishedAt: 20_000 },
      { title: "Ask HN: & why?", url: "https://news.ycombinator.com/item?id=1", publishedAt: 10_000 },
    ]);
    expect(() => parseHackerNews("{}")).toThrow();
  });
});
