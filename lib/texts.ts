import type { Article, SourceLink } from "./types.ts";

/** Raise it when the instructions change enough to write every text again. */
const VERSION = 1;
const MAX_SOURCES = 5;

/** A headline and a summary in Spanish, written by Claude from what the feeds say. */
export interface StoryText {
  title: string;
  excerpt?: string;
  /** URLs of the items it was written from. */
  from: string[];
  version: number;
}

/** A story that needs a text: several publishers tell it, or its only one is not in Spanish. */
export interface PendingStory {
  sources: SourceLink[];
}

export const toLink = ({ source, url, title, lang, excerpt, viaGoogleNews }: Article): SourceLink => ({
  name: source,
  url,
  title,
  lang,
  excerpt,
  viaGoogleNews,
});

/** Every publisher of a story, the best one first. Hacker News and Lobsters often link to the page of another one. */
export const storySources = (article: Article): SourceLink[] =>
  [toLink(article), ...article.alsoIn].filter(({ url }, index, all) => all.findIndex((other) => other.url === url) === index);

/** The ones to write from: those with a summary say more. */
function textSources(article: Article): SourceLink[] {
  const sources = storySources(article);
  if (sources.length === 1) return article.lang === "es" ? [] : sources;
  return sources.toSorted((a, b) => Number(Boolean(b.excerpt)) - Number(Boolean(a.excerpt))).slice(0, MAX_SOURCES);
}

const textsByUrl = (texts: StoryText[]) => new Map(texts.flatMap((text) => text.from.map((url) => [url, text] as const)));

const isCurrent = (text: StoryText | undefined, sources: SourceLink[]) =>
  text?.version === VERSION && text.from.length === sources.length && sources.every(({ url }) => text.from.includes(url));

/** The stories that have no text yet, or have one from other sources. */
export function selectPending(articles: Article[], texts: StoryText[] = []): PendingStory[] {
  const byUrl = textsByUrl(texts);
  return articles
    .map((article) => ({ sources: textSources(article) }))
    .filter(({ sources }) => sources.length > 0 && !isCurrent(byUrl.get(sources[0]!.url), sources));
}

/** Until a story gets its new text it keeps the previous one. */
export function addTexts(articles: Article[], texts: StoryText[] = []): Article[] {
  const byUrl = textsByUrl(texts);
  return articles.map((article) => {
    if (textSources(article).length === 0) return article;
    const text = storySources(article)
      .map(({ url }) => byUrl.get(url))
      // The translation of one publisher does not speak for the others.
      .find((found) => found && (found.from.length > 1 || found.from[0] === article.url));
    return text ? { ...article, text: { title: text.title, excerpt: text.excerpt } } : article;
  });
}

const LIMITS = { combined: { title: 90, excerpt: 240 }, translated: { title: 160, excerpt: 320 } };

/** Figures without separators, because "2,500" and "2.500" are the same one. */
const figures = (text: string) => (text.match(/\d+(?:[.,]\d+)*/g) ?? []).map((figure) => figure.replace(/[.,]/g, ""));
/** "$1.5bn" is "1.500 millones" in Spanish. */
const BILLION = /\d ?(?:bn|b|tn)\b|billion|trillion/i;
const withoutZeros = (figure: string) => figure.replace(/0+$/, "");

function findProblems(title: unknown, excerpt: unknown, sources: SourceLink[]): string[] {
  if (typeof title !== "string" || !title.trim()) return ["the title is missing"];
  if (excerpt !== undefined && excerpt !== null && typeof excerpt !== "string") return ["the excerpt is not a text"];
  const limits = sources.length > 1 ? LIMITS.combined : LIMITS.translated;
  const problems: string[] = [];
  if (title.length > limits.title) problems.push(`the title has ${title.length} characters, more than ${limits.title}`);
  if (excerpt && excerpt.length > limits.excerpt) {
    problems.push(`the excerpt has ${excerpt.length} characters, more than ${limits.excerpt}`);
  }
  if (excerpt && !sources.some((source) => source.excerpt)) problems.push("no source has a summary, so the excerpt must be null");
  const text = `${title} ${excerpt ?? ""}`;
  if (/https?:|www\.|<\/?[a-z]/i.test(text)) problems.push("links and HTML are not allowed");
  const original = sources.map((source) => `${source.title} ${source.excerpt ?? ""}`).join(" ");
  const known = new Set(figures(original));
  const rounded = BILLION.test(original) ? new Set([...known].map(withoutZeros)) : undefined;
  for (const figure of figures(text)) {
    if (!known.has(figure) && !rounded?.has(withoutZeros(figure))) problems.push(`the figure ${figure} is not in the sources`);
  }
  return problems;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Reads what Claude wrote, by the number of each story in the list. */
export function readTexts(value: unknown, stories: PendingStory[]): { texts: StoryText[]; problems: string[] } {
  if (!isRecord(value)) return { texts: [], problems: ['The answer must be {"1": {"title": "...", "excerpt": "..."}}'] };
  const texts: StoryText[] = [];
  const problems = Object.keys(value)
    .filter((id) => !stories[Number(id) - 1])
    .map((id) => `Unknown story ${id.slice(0, 20)}`);
  stories.forEach(({ sources }, index) => {
    const id = String(index + 1);
    const { title, excerpt } = isRecord(value[id]) ? value[id] : {};
    const found = findProblems(title, excerpt, sources);
    if (found.length > 0) problems.push(`Story ${id}: ${found.join("; ")}`);
    else texts.push(toText(title as string, excerpt as string | null | undefined, sources));
  });
  return { texts, problems };
}

const toText = (title: string, excerpt: string | null | undefined, sources: SourceLink[]): StoryText => ({
  title: title.trim(),
  excerpt: excerpt?.trim() || undefined,
  from: sources.map(({ url }) => url),
  version: VERSION,
});

/** Checks the texts again before publishing them: they come from a store that is not trusted. */
export function checkTexts(value: unknown, known: Map<string, Article>): { texts: StoryText[]; problems: string[] } {
  const texts: StoryText[] = [];
  const problems: string[] = [];
  for (const item of Array.isArray(value) ? value : []) {
    const from: unknown[] = isRecord(item) && Array.isArray(item.from) ? [...new Set(item.from)] : [];
    const sources = from.flatMap((url) => (typeof url === "string" && known.has(url) ? [toLink(known.get(url)!)] : []));
    if (sources.length === 0 || sources.length !== from.length || sources.length > MAX_SOURCES) {
      problems.push("Text from unknown items");
      continue;
    }
    const { title, excerpt } = item as Record<string, unknown>;
    const found = findProblems(title, excerpt, sources);
    if (found.length > 0) problems.push(`Text of ${from[0]}: ${found.join("; ")}`);
    else texts.push(toText(title as string, excerpt as string | null | undefined, sources));
  }
  return { texts, problems };
}

/** The new texts replace those of the same items. Texts of items that are gone are forgotten. */
export function joinTexts(previous: StoryText[] = [], next: StoryText[], known: Map<string, unknown>): StoryText[] {
  const replaced = new Set(next.flatMap(({ from }) => from));
  const kept = previous.filter(({ from }) => from.some((url) => known.has(url)) && !from.some((url) => replaced.has(url)));
  return [...kept, ...next];
}

/** What Claude reads: the publishers of each story, with its number. */
export function listPending(stories: PendingStory[]): string {
  return stories
    .map(({ sources }, index) => {
      const task = sources.length > 1 ? "combine" : "translate";
      const only = sources.some(({ excerpt }) => excerpt) ? "" : ", headline only";
      const lines = sources.map(({ name, lang, title, excerpt }) => `- ${lang} | ${name} | ${title}${excerpt ? ` | ${excerpt}` : ""}`);
      return [`## ${index + 1} ${task}${only}`, ...lines].join("\n");
    })
    .join("\n\n");
}
