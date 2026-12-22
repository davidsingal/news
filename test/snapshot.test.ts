import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildSectionNews } from "../lib/news.ts";
import { SECTIONS } from "../lib/sections.ts";
import { refreshSnapshot } from "../lib/refresh.ts";
import { buildSnapshot, parseSnapshot } from "../lib/snapshot.ts";
import type { RawItem, Source } from "../lib/types.ts";

const HOUR = 3_600_000;
const NOW = Date.UTC(2026, 11, 22, 12);
const source = (id: string): Source => ({ name: id, url: `https://example.com/${id}` });
const [a, b] = [source("a"), source("b")];
const item = (id: string): RawItem => ({ title: id, url: `https://example.com/news/${id}`, publishedAt: NOW });
const loadAll = async ({ name }: Source) => [item(name)];
const failing = (name: string) => async (requested: Source) => {
  if (requested.name === name) throw new Error("HTTP 403");
  return [item("new")];
};

beforeEach(() => void vi.spyOn(console, "warn").mockImplementation(() => {}));
afterEach(() => void vi.unstubAllEnvs());

describe("buildSnapshot", () => {
  it("keeps the previous items of a source that fails", async () => {
    const previous = await buildSnapshot([a, b], loadAll, undefined, NOW);
    const next = await buildSnapshot([a, b], failing("a"), previous, NOW + 7 * HOUR);
    expect(next.refreshedAt).toBe(NOW + 7 * HOUR);
    expect(next.sources[a.url]).toEqual({ items: [item("a")], fetchedAt: NOW });
    expect(next.sources[b.url]).toEqual({ items: [item("new")], fetchedAt: NOW + 7 * HOUR });
  });

  it("drops them after two days, counted from the last answer", async () => {
    let snapshot = await buildSnapshot([a, b], loadAll, undefined, NOW);
    snapshot = await buildSnapshot([a, b], failing("a"), snapshot, NOW + 40 * HOUR);
    expect(snapshot.sources[a.url]).toBeDefined();
    snapshot = await buildSnapshot([a, b], failing("a"), snapshot, NOW + 49 * HOUR);
    expect(snapshot.sources[a.url]).toBeUndefined();
  });

  it("does not replace good items with an empty answer", async () => {
    const previous = await buildSnapshot([a], loadAll, undefined, NOW);
    const next = await buildSnapshot([a], async () => [], previous, NOW + HOUR);
    expect(next.sources[a.url]!.items).toEqual([item("a")]);
  });

  it("throws when every source fails, so that nothing is saved", async () => {
    const previous = await buildSnapshot([a], loadAll, undefined, NOW);
    await expect(buildSnapshot([a], failing("a"), previous, NOW + HOUR)).rejects.toThrow("No source answered");
  });
});

it("ignores a damaged snapshot", () => {
  expect(parseSnapshot("{")).toBeUndefined();
  expect(parseSnapshot("null")).toBeUndefined();
  expect(parseSnapshot('{"refreshedAt":1}')).toBeUndefined();
  expect(parseSnapshot('{"refreshedAt":1,"sources":{}}')).toEqual({ refreshedAt: 1, sources: {} });
});

it("does not let a preview replace the production snapshot", async () => {
  vi.stubEnv("VERCEL_ENV", "preview");
  vi.stubEnv("SNAPSHOT_PATH", "");
  await expect(refreshSnapshot()).rejects.toThrow("Only production");
});

it("tells apart sources with previous items and sources with none", () => {
  const section = { ...SECTIONS[0]!, sources: [a, b, source("c")], exclude: undefined };
  const news = buildSectionNews(section, {
    refreshedAt: NOW,
    sources: {
      [a.url]: { items: [item("Primera noticia")], fetchedAt: NOW },
      [b.url]: { items: [item("Otra distinta")], fetchedAt: NOW - HOUR },
    },
  });
  expect(news.articles).toHaveLength(2);
  expect(news.savedSources).toEqual(["b"]);
  expect(news.failedSources).toEqual(["c"]);
});
