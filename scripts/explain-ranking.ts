// Shows why each story ranks where it does: `pnpm rank [section]`.
import { getSectionNews } from "../lib/news.ts";
import { MAX_SECTION_STORIES, pickHighlights } from "../lib/rank.ts";
import { SECTIONS } from "../lib/sections.ts";
import type { Article } from "../lib/types.ts";

const only = process.argv[2];
const all = await Promise.all(SECTIONS.filter(({ id }) => !only || id === only).map(getSectionNews));

const line = (article: Article) =>
  [
    article.score.toFixed(2),
    `${Math.round((Date.now() - article.publishedAt) / 3_600_000)}h`.padStart(4),
    `x${article.alsoIn.length + 1}`,
    `${article.source} | ${article.title.slice(0, 90)}`,
    article.alsoIn.length > 0 ? `(+ ${article.alsoIn.map(({ name }) => name).join(", ")})` : "",
    article.topics.length > 0 ? `[${article.topics.join(", ")}]` : "",
  ].join("  ");

for (const { section, articles } of all) {
  console.log(`\n${section.title}`);
  for (const article of articles.slice(0, MAX_SECTION_STORIES)) console.log(line(article));
}
if (!only) {
  console.log("\nDestacadas");
  for (const article of pickHighlights(all.map(({ articles }) => articles))) console.log(line(article));
}
