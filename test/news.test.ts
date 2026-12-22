import { describe, expect, it } from "vitest";
import { knownItems } from "../lib/news.ts";
import { SECTIONS } from "../lib/sections.ts";
import type { Snapshot } from "../lib/snapshot.ts";

const now = Date.parse("2026-12-22T12:00:00Z");
const page = "https://blog.github.com/git";
const feed = (name: string) => SECTIONS.flatMap(({ sources }) => sources).find((source) => source.name === name)!.url;
const item = (excerpt?: string) => ({ title: "Highlights from Git 2.98", url: page, publishedAt: now, excerpt });

describe("knownItems", () => {
  it("keeps the item with a summary when two sources link to the same page", () => {
    const sources = {
      [feed("GitHub Blog")]: { items: [item("Git 2.98 speeds up pushes")] },
      [feed("Lobsters")]: { items: [item()] },
    } as unknown as Snapshot["sources"];
    expect(knownItems({ refreshedAt: now, sources }).get(page)).toMatchObject({ source: "GitHub Blog", excerpt: "Git 2.98 speeds up pushes" });
  });
});
