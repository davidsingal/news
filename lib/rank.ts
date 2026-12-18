import type { Article, RawItem, Section, Source } from "./types.ts";

const HOUR = 3_600_000;
const FUTURE_TOLERANCE = 2 * HOUR;
const KEYWORD_BOOST = 1.6;
const DEMOTE_FACTOR = 0.4;

export const MAX_HIGHLIGHTS = 10;
const MAX_HIGHLIGHTS_PER_SECTION = 2;

export function toArticles(items: RawItem[], source: Source, section: Section, now: number): Article[] {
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

    const matches = section.keywords?.test(`${title} ${item.excerpt ?? ""}`) ?? false;
    if (source.onlyKeywords && !matches) return [];

    const demoted = section.demote?.test(title) ?? false;

    const decay = 0.5 ** (Math.max(age, 0) / HOUR / section.halfLifeHours);
    // Publishers put their main stories first.
    const prominence = 1 / (1 + position * 0.04);
    const score = (source.weight ?? 1) * decay * prominence * (matches ? KEYWORD_BOOST : 1) * (demoted ? DEMOTE_FACTOR : 1);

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

function sameStory(a: Set<string>, b: Set<string>): boolean {
  let shared = 0;
  for (const token of a) if (b.has(token)) shared++;
  const smaller = Math.min(a.size, b.size);
  return (
    (shared >= 4 && shared / smaller >= 0.55) ||
    (shared >= 3 && shared === smaller) ||
    (shared >= 2 && shared === a.size && shared === b.size)
  );
}

/** Groups items about the same story. The best one wins and links to the rest. */
export function mergeStories(articles: Article[]): Article[] {
  const groups: { lead: Article; tokens: Set<string> }[] = [];
  for (const article of articles.toSorted((a, b) => b.score - a.score)) {
    const tokens = titleTokens(article.title);
    const group = groups.find(
      (g) =>
        g.lead.url === article.url ||
        // Every town publishes its own "Programación de Navidad".
        (!(g.lead.official && article.official && g.lead.source !== article.source) && sameStory(g.tokens, tokens)),
    );
    if (!group) {
      groups.push({ lead: { ...article, alsoIn: [...article.alsoIn] }, tokens });
      continue;
    }
    const { lead } = group;
    const known = lead.source === article.source || lead.alsoIn.some((other) => other.name === article.source);
    if (!known) lead.alsoIn.push({ name: article.source, url: article.url });
    lead.image ??= article.image;
  }
  // A story several publishers carry matters more.
  return groups
    .map(({ lead }) => ({ ...lead, score: lead.score * (1 + 0.3 * Math.min(lead.alsoIn.length, 3)) }))
    .sort((a, b) => b.score - a.score);
}

/** Expects articles sorted by score. */
export function limitPerSource(articles: Article[], max = Infinity): Article[] {
  const counts = new Map<string, number>();
  return articles.filter(({ source }) => {
    const count = (counts.get(source) ?? 0) + 1;
    counts.set(source, count);
    return count <= max;
  });
}

/**
 * Raw scores are not comparable between sections (each one decays at its own pace),
 * so they are taken relative to the best story of the section. How many publishers
 * carry a story then decides what opens the front page.
 */
function frontPageScore(article: Article, best: number): number {
  return (article.score / best) * (1 + 0.3 * Math.min(article.alsoIn.length, 4)) * (article.image ? 1.15 : 1);
}

/** One story per section first, then the best of the rest, capped per section. */
export function pickHighlights(sections: Article[][]): Article[] {
  const ranked = sections.map((articles) => {
    const best = articles[0]?.score || 1;
    return articles
      .map((article) => ({ article, rank: frontPageScore(article, best) }))
      .sort((a, b) => b.rank - a.rank);
  });
  const picked: { article: Article; rank: number }[] = [];
  const tryPick = (candidate: { article: Article; rank: number }): boolean => {
    const { article } = candidate;
    if (picked.length >= MAX_HIGHLIGHTS) return false;
    if (picked.filter((p) => p.article.section === article.section).length >= MAX_HIGHLIGHTS_PER_SECTION) return false;
    const tokens = titleTokens(article.title);
    if (picked.some((p) => p.article.url === article.url || sameStory(titleTokens(p.article.title), tokens))) {
      return false;
    }
    picked.push(candidate);
    return true;
  };
  for (const candidates of ranked) candidates.some(tryPick);
  for (const candidate of ranked.flat().sort((a, b) => b.rank - a.rank)) tryPick(candidate);
  return picked.sort((a, b) => b.rank - a.rank).map(({ article }) => article);
}
