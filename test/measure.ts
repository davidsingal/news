import { groupStories } from "../lib/rank.ts";
import type { Article } from "../lib/types.ts";
import { HEADLINES, PAIRS } from "./fixtures/stories.ts";

type Titles = [string, string];

/** Groups the headlines of each section, as the pages do, and checks every judged pair. */
export function measure() {
  const groupOf = new Map<string, number>();
  let group = 0;
  for (const section of new Set(HEADLINES.map((headline) => headline.section))) {
    const articles = HEADLINES.filter((headline) => headline.section === section).map(
      ({ id, title, source, official = false }): Article => ({
        title,
        url: String(id),
        source,
        official,
        section,
        viaGoogleNews: false,
        lang: "es",
        publishedAt: 0,
        score: 1,
        topics: [],
        alsoIn: [],
      }),
    );
    for (const items of groupStories(articles)) {
      group++;
      for (const { url } of items) groupOf.set(url, group);
    }
  }
  const title = (id: number) => HEADLINES.find((headline) => headline.id === id)!.title;
  const result = { found: [] as Titles[], missed: [] as Titles[], wrong: [] as Titles[], doubtful: [] as Titles[] };
  for (const [a, b, verdict] of PAIRS) {
    const merged = groupOf.get(String(a)) === groupOf.get(String(b));
    const titles: Titles = [title(a), title(b)];
    if (verdict === "same") result[merged ? "found" : "missed"].push(titles);
    else if (merged) result[verdict === "different" ? "wrong" : "doubtful"].push(titles);
  }
  return result;
}
