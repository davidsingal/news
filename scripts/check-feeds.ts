// Checks every configured feed in parallel: `pnpm check:feeds`.
import { fetchFeed } from "../lib/feeds.ts";
import { toArticles } from "../lib/rank.ts";
import { SECTIONS } from "../lib/sections.ts";

const now = Date.now();
const rows = await Promise.all(
  SECTIONS.flatMap((section) =>
    section.sources.map(async (source) => {
      const row = { section: section.id, source: source.name };
      try {
        const items = await fetchFeed(source);
        const usable = toArticles(items, source, section, now);
        const newest = Math.max(...items.map((item) => item.publishedAt));
        return {
          ...row,
          items: items.length,
          usable: usable.length,
          images: usable.filter((article) => article.image).length,
          newestHours: Math.round((now - newest) / 3_600_000),
          error: "",
        };
      } catch (error) {
        return { ...row, items: 0, usable: 0, images: 0, newestHours: NaN, error: String(error) };
      }
    }),
  ),
);
console.table(rows);
if (rows.some((row) => row.error)) process.exitCode = 1;
