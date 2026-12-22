import { type Judgement, kindTopic } from "./judgement.ts";
import { toLink } from "./texts.ts";
import type { Article, RawItem, Section, Source, Topic } from "./types.ts";

const HOUR = 3_600_000;
const FUTURE_TOLERANCE = 2 * HOUR;
/** Many feeds are chronological, so the position only nudges the score. */
const MIN_PROMINENCE = 0.65;
const COVERAGE_BONUS = 0.6;
const DEFAULT_MAX_PER_SOURCE = 4;
const REPEATED_SOURCE_FACTOR = 0.5;

export const MAX_SECTION_STORIES = 16;
/** One lead and a row of four cards. */
export const MAX_HIGHLIGHTS = 5;
const MAX_HIGHLIGHTS_PER_SECTION = 1;

/** The strongest boost and the strongest penalty apply; several boosts never pile up. */
function applyTopics(title: string, topics: Topic[] = [], kind?: Omit<Topic, "match">) {
  const matched: Omit<Topic, "match">[] = topics.filter(({ match }) => match.test(title));
  if (kind) matched.push(kind);
  const factors = matched.map(({ factor }) => factor);
  return { factor: Math.max(1, ...factors) * Math.min(1, ...factors), labels: matched.map(({ label }) => label) };
}

export function toArticles(items: RawItem[], source: Source, section: Section, now: number, kinds: Judgement["kinds"] = {}): Article[] {
  return items.flatMap((item, position) => {
    const publisher = source.aggregator ? item.publisher : undefined;
    // Google News appends " - Publisher" to every title.
    const title =
      publisher && item.title.endsWith(` - ${publisher}`)
        ? item.title.slice(0, -(publisher.length + 3))
        : item.title;

    const age = now - item.publishedAt;
    if (age < -FUTURE_TOLERANCE || age > section.maxAgeHours * HOUR) return [];
    if (section.exclude?.test(`${title} ${publisher ?? ""}`)) return [];

    if (source.onlyKeywords && !section.keywords?.test(`${title} ${item.excerpt ?? ""}`)) return [];

    const topics = applyTopics(title, section.topics, kindTopic(kinds[item.url]));
    const freshness = 0.5 ** (Math.max(age, 0) / HOUR / section.halfLifeHours);
    const prominence = Math.max(MIN_PROMINENCE, 1 / (1 + position * 0.04));
    const score = (source.weight ?? 1) * freshness * prominence * topics.factor;

    return [
      {
        title,
        url: item.url,
        source: publisher ?? source.name,
        viaGoogleNews: source.aggregator ?? false,
        official: source.official ?? false,
        lang: source.lang ?? "es",
        section: section.id,
        publishedAt: item.publishedAt,
        excerpt: source.excerpt === false ? undefined : item.excerpt,
        image: item.image,
        score,
        topics: topics.labels,
        alsoIn: [],
      },
    ];
  });
}

const STOPWORDS = new Set(
  "para como pero sobre entre desde hasta tras ante este esta estos estas donde cuando porque más sus los las del con por una uno que the and for with from that this after into over amb dels les per".split(" "),
);

export function titleTokens(title: string): Set<string> {
  const words = title
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .match(/[\p{L}\p{N}]+/gu);
  return new Set((words ?? []).filter((word) => (word.length > 2 || /^\d+$/.test(word)) && !STOPWORDS.has(word)));
}

/** Titles that must share a word before it stops telling stories apart, in number and in proportion. */
const COMMON_MIN_TITLES = 6;
const COMMON_SHARE = 0.04;
const YEAR = /^20\d\d$/;

/** Words of the topic of the day, such as "indulto": sharing them does not make two items the same story. */
function commonWords(titles: Set<string>[]): Set<string> {
  const counts = new Map<string, number>();
  for (const tokens of titles) for (const token of tokens) counts.set(token, (counts.get(token) ?? 0) + 1);
  const min = Math.max(COMMON_MIN_TITLES, titles.length * COMMON_SHARE);
  return new Set([...counts].filter(([, count]) => count >= min).map(([token]) => token));
}

/** Prefers to miss a repeated story over merging two different ones, which would hide one of them. */
function sameStory(a: Set<string>, b: Set<string>, common: Set<string> = new Set()): boolean {
  const shared = [...a].filter((token) => b.has(token));
  const telling = shared.filter((token) => !common.has(token) && !YEAR.test(token)).length;
  const overlap = shared.length / Math.min(a.size, b.size);
  return (
    (telling >= 5 && overlap >= 0.5) ||
    (telling >= 3 && shared.length >= 4 && overlap >= 0.55) ||
    (telling >= 2 && shared.length >= 3 && overlap === 1) ||
    (telling >= 2 && shared.length === a.size && shared.length === b.size)
  );
}

/** Groups items about the same story, best first. The best item of each group leads it. `keys` are the stories already judged. */
export function groupStories(articles: Article[], keys: Map<string, string> = new Map()): Article[][] {
  const sorted = articles.toSorted((a, b) => b.score - a.score).map((article) => ({ article, tokens: titleTokens(article.title) }));
  const common = commonWords(sorted.map(({ tokens }) => tokens));
  const groups: { items: Article[]; tokens: Set<string> }[] = [];
  for (const { article, tokens } of sorted) {
    const group = groups.find(({ items, tokens: leadTokens }) => {
      const lead = items[0]!;
      if (lead.url === article.url) return true;
      // Every town publishes its own "Programación de Navidad".
      if (lead.official && article.official && lead.source !== article.source) return false;
      return sameStory(leadTokens, tokens, common);
    });
    if (group) group.items.push(article);
    else groups.push({ items: [article], tokens });
  }
  return joinByKey(groups.map(({ items }) => items), keys);
}

/** The judged stories add up to what the rules grouped, whichever item leads. Expects the best group first. */
function joinByKey(groups: Article[][], keys: Map<string, string>): Article[][] {
  const joined: Article[][] = [];
  for (const items of groups) {
    const own = new Set(items.flatMap(({ url }) => keys.get(url) ?? []));
    const same = joined.filter((other) => other.some(({ url }) => own.has(keys.get(url) ?? "")));
    if (same.length === 0) joined.push([...items]);
    else same[0]!.push(...items, ...same.slice(1).flatMap((other) => other.splice(0)));
  }
  return joined.filter((items) => items.length > 0);
}

export const coverageFactor = (otherPublishers: number) => 1 + COVERAGE_BONUS * Math.min(otherPublishers, 3);

/** One article per story: the best one, which links to the other publishers. */
export function mergeStories(articles: Article[], keys: Map<string, string> = new Map()): Article[] {
  return groupStories(articles, keys)
    .map(([lead, ...others]) => {
      const story = [lead!, ...others].map(({ url }) => keys.get(url)).find(Boolean);
      const merged: Article = { ...lead!, story, alsoIn: [...lead!.alsoIn] };
      for (const other of others) {
        const known = merged.source === other.source || merged.alsoIn.some(({ name }) => name === other.source);
        if (!known) merged.alsoIn.push(toLink(other));
        merged.image ??= other.image;
      }
      // A story several publishers carry matters more.
      merged.score *= coverageFactor(merged.alsoIn.length);
      return merged;
    })
    .sort((a, b) => b.score - a.score);
}

/** Every item of a source beyond the limit scores a bit less than the one before, so no source takes over a section. */
export function limitPerSource(articles: Article[], max = DEFAULT_MAX_PER_SOURCE): Article[] {
  const counts = new Map<string, number>();
  return articles
    .toSorted((a, b) => b.score - a.score)
    .map((article) => {
      const count = (counts.get(article.source) ?? 0) + 1;
      counts.set(article.source, count);
      return count > max ? { ...article, score: article.score * REPEATED_SOURCE_FACTOR ** (count - max) } : article;
    })
    .sort((a, b) => b.score - a.score);
}

/**
 * Raw scores are not comparable between sections (each one decays at its own pace),
 * so they are taken relative to the best story of the section. How many publishers
 * carry a story then decides what opens the front page.
 */
function frontPageScore(article: Article, best: number): number {
  return (article.score / best) * (1 + 0.3 * Math.min(article.alsoIn.length, 4)) * (article.image ? 1.15 : 1);
}

/** The best stories of the day, capped per section. Every section also has its own block below them. */
export function pickHighlights(sections: Article[][]): Article[] {
  const ranked = sections
    .flatMap((articles) => {
      const best = articles[0]?.score || 1;
      return articles.map((article) => ({ article, rank: frontPageScore(article, best) }));
    })
    .sort((a, b) => b.rank - a.rank);
  const picked: Article[] = [];
  for (const { article } of ranked) {
    if (picked.length >= MAX_HIGHLIGHTS) break;
    if (picked.filter(({ section }) => section === article.section).length >= MAX_HIGHLIGHTS_PER_SECTION) continue;
    const tokens = titleTokens(article.title);
    if (picked.some((p) => p.url === article.url || sameStory(titleTokens(p.title), tokens))) continue;
    picked.push(article);
  }
  return picked;
}
