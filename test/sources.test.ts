import { describe, expect, it } from "vitest";
import { fetchHackerNews, toRawItems } from "../lib/hacker-news.ts";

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
