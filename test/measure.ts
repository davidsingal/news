import { type Candidate, joinJudgements, type Judgement } from "../lib/judgement.ts";
import { groupStories } from "../lib/rank.ts";
import type { Article } from "../lib/types.ts";
import { HEADLINES, PAIRS } from "./fixtures/stories.ts";

type Titles = [string, string];

const ARTICLES = HEADLINES.map(
  ({ id, title, source, section, official = false }): Article => ({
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

/** The headlines as the scheduled task of Claude would get them, to try a model or its instructions. */
export const CANDIDATES: Candidate[] = ARTICLES.toSorted((a, b) => a.section.localeCompare(b.section)).map(
  ({ url, section, source, official, title }, index) => ({ id: index + 1, url, section, source, official, title, isNew: true }),
);

/** Groups the headlines of each section by the rules, adds what was judged, and checks every pair. */
export function measure(judgement: Judgement = { groups: [], kinds: {} }) {
  const sections = [...new Set(ARTICLES.map(({ section }) => section))];
  const byRules = sections.flatMap((id) => groupStories(ARTICLES.filter(({ section }) => section === id)));
  const known = new Map(ARTICLES.map((article) => [article.url, article]));
  const rules: Judgement = { groups: byRules.map((items) => items.map(({ url }) => url)), kinds: {} };
  const { groups } = joinJudgements(rules, judgement, known);
  const together = (a: number, b: number) => groups.some((urls) => urls.includes(String(a)) && urls.includes(String(b)));
  const title = (id: number) => HEADLINES.find((headline) => headline.id === id)!.title;
  const result = { found: [] as Titles[], missed: [] as Titles[], wrong: [] as Titles[], doubtful: [] as Titles[] };
  for (const [a, b, verdict] of PAIRS) {
    const titles: Titles = [title(a), title(b)];
    if (verdict === "same") result[together(a, b) ? "found" : "missed"].push(titles);
    else if (together(a, b)) result[verdict === "different" ? "wrong" : "doubtful"].push(titles);
  }
  return result;
}
