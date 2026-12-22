import { expect, it, vi } from "vitest";
import { LARGE_IMAGE_BYTES, LARGE_LEAD_IMAGE_BYTES, measureImages, shouldResize, unlistedHosts } from "../lib/images.ts";
import { buildSectionNews, shownImages } from "../lib/news.ts";
import { SECTIONS } from "../lib/sections.ts";

const LISTED = "https://venturada.org/a.jpg";
const UNLISTED = "https://example.com/a.jpg";

it("resizes only photos over the threshold or of unknown size, from listed servers", () => {
  expect(shouldResize(LISTED, { [LISTED]: LARGE_IMAGE_BYTES + 1 })).toBe(true);
  expect(shouldResize(LISTED, { [LISTED]: null })).toBe(true);
  expect(shouldResize(LISTED, { [LISTED]: LARGE_IMAGE_BYTES })).toBe(false);
  expect(shouldResize(LISTED, { [LISTED]: LARGE_IMAGE_BYTES }, { lead: true })).toBe(true);
  expect(shouldResize(LISTED, { [LISTED]: LARGE_LEAD_IMAGE_BYTES }, { lead: true })).toBe(false);
  expect(shouldResize(LISTED, {})).toBe(false);
  expect(shouldResize(LISTED)).toBe(false);
  expect(shouldResize(UNLISTED, { [UNLISTED]: LARGE_IMAGE_BYTES + 1 })).toBe(false);
});

it("reports the servers of large photos that are not listed", () => {
  const big = LARGE_IMAGE_BYTES + 1;
  expect(unlistedHosts({ [LISTED]: big, [UNLISTED]: big, "https://small.example/a.jpg": 1 })).toEqual(["example.com"]);
});

it("measures new photos once and forgets those no longer shown", async () => {
  const measure = vi.fn(async (url: string) => {
    if (url === "broken") throw new Error("HTTP 404");
    return url === "unknown" ? null : 5;
  });
  const sizes = await measureImages(["known", "new", "new", "unknown", "broken"], { known: 1, gone: 2 }, measure);
  expect(sizes).toEqual({ known: 1, new: 5, unknown: null });
  expect(measure.mock.calls.flat()).toEqual(["new", "unknown", "broken"]);
});

it("marks the heavy photos of a section", () => {
  const section = SECTIONS.find(({ id }) => id === "internacional")!;
  const { url } = section.sources[0]!;
  const now = Date.UTC(2026, 11, 22, 12);
  const items = [
    { title: "Primera noticia importante", url: "https://example.com/1", publishedAt: now, image: LISTED },
    { title: "Otra cosa distinta", url: "https://example.com/2", publishedAt: now, image: UNLISTED },
  ];
  const snapshot = { refreshedAt: now, sources: { [url]: { items, fetchedAt: now } }, imageSizes: { [LISTED]: null } };
  expect(new Set(shownImages(snapshot))).toEqual(new Set([LISTED, UNLISTED]));
  const { articles } = buildSectionNews(section, snapshot);
  expect(articles.map(({ image, resizeImage }) => [image, resizeImage ?? false])).toEqual([
    [LISTED, true],
    [UNLISTED, false],
  ]);
});
