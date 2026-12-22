import { storySources } from "./texts.ts";
import type { Article, Section } from "./types.ts";

/** What an item is, when it is not plain news. The factor joins those of the section topics. */
export const KIND_FACTORS = { service: 1.3, opinion: 0.5, live: 0.4, filler: 0.2, offtopic: 0.1 } as const;
export type Kind = keyof typeof KIND_FACTORS;
const KIND_LABELS: Record<Kind, string> = {
  service: "servicio",
  opinion: "opinión",
  live: "directo",
  filler: "relleno",
  offtopic: "ajena a la sección",
};

/** What Claude decided about the items of a snapshot, always by item URL. */
export interface Judgement {
  /** Each group tells one story. */
  groups: string[][];
  /** Every judged item, `null` for plain news. */
  kinds: Record<string, Kind | null>;
}

/** Items by the id that an answer uses. */
export type Known = Map<string, Pick<Article, "source" | "official">>;

/** A group this large is a topic, not a story. */
const MAX_GROUP = 15;
export const CANDIDATES_PER_SECTION = 40;

export const kindTopic = (kind: Kind | null | undefined) =>
  kind ? { label: KIND_LABELS[kind], factor: KIND_FACTORS[kind] } : undefined;

/** Item URL to the key of its story. */
export function storyKeys({ groups }: Judgement): Map<string, string> {
  return new Map(groups.flatMap((urls) => urls.map((url): [string, string] => [url, urls[0]!])));
}

const isKind = (value: unknown): value is Kind => typeof value === "string" && Object.hasOwn(KIND_FACTORS, value);
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Reads an answer that cannot be trusted: it comes from a model that has read text of others.
 * Whatever is not valid is left out and explained, the rest is kept.
 */
export function readJudgement(value: unknown, known: Known): { judgement: Judgement; problems: string[] } {
  const judgement: Judgement = { groups: [], kinds: {} };
  const problems: string[] = [];
  if (!isRecord(value) || !Array.isArray(value.groups) || !isRecord(value.kinds)) {
    return { judgement, problems: ['The answer must be {"groups": [...], "kinds": {...}}'] };
  }
  const used = new Set<string>();
  for (const group of value.groups) {
    if (!Array.isArray(group) || !group.every((id) => typeof id === "string")) {
      problems.push(`Not a list of ids: ${JSON.stringify(group)?.slice(0, 80)}`);
      continue;
    }
    const ids = [...new Set(group as string[])];
    const name = ids.slice(0, 4).join(", ");
    const towns = new Set(ids.flatMap((id) => (known.get(id)?.official ? [known.get(id)!.source] : [])));
    if (ids.some((id) => !known.has(id))) problems.push(`Unknown id in group ${name}`);
    else if (ids.length < 2) problems.push(`Group with a single item: ${name}`);
    else if (ids.length > MAX_GROUP) problems.push(`Group with more than ${MAX_GROUP} items: ${name}`);
    else if (ids.some((id) => used.has(id))) problems.push(`Item in two groups: ${name}`);
    else if (towns.size > 1) problems.push(`Notices of different town halls together: ${name}`);
    else {
      for (const id of ids) used.add(id);
      judgement.groups.push(ids);
    }
  }
  for (const [id, kind] of Object.entries(value.kinds)) {
    if (!known.has(id)) problems.push(`Unknown id in kinds: ${id.slice(0, 80)}`);
    else if (kind !== null && !isKind(kind)) problems.push(`Unknown kind of ${id.slice(0, 80)}`);
    else judgement.kinds[id] = kind;
  }
  return { judgement, problems };
}

/** Joins two judgements and forgets the items that are no longer in the snapshot. */
export function joinJudgements(previous: Judgement | undefined, next: Judgement, known: Known): Judgement {
  const keys = new Map<string, Set<string>>();
  for (const urls of [...(previous?.groups ?? []), ...next.groups]) {
    const joined = new Set(urls.flatMap((url) => [...(keys.get(url) ?? [url])]));
    for (const url of joined) keys.set(url, joined);
  }
  const groups = [...new Set(keys.values())].map((urls) => [...urls].filter((url) => known.has(url)));
  const kinds = Object.entries({ ...previous?.kinds, ...next.kinds }).filter(([url]) => known.has(url));
  // Two valid groups can add up to one that is not.
  return readJudgement({ groups: groups.filter((urls) => urls.length > 1), kinds: Object.fromEntries(kinds) }, known).judgement;
}

/** A story in several sections stays where it ranks best, and links to the publishers of the others. */
export function dropRepeatedAcrossSections(sections: Article[][], coverage: (publishers: number) => number): Article[][] {
  const winners = new Map<string, { article: Article; rank: number }>();
  for (const articles of sections) {
    for (const article of articles) {
      if (!article.story) continue;
      const rank = article.score / (articles[0]?.score || 1);
      if (rank > (winners.get(article.story)?.rank ?? -1)) winners.set(article.story, { article, rank });
    }
  }
  const stories = sections.flat().filter(({ story }) => story);
  return sections.map((articles) =>
    articles
      .filter((article) => !article.story || winners.get(article.story)!.article === article)
      .map((article) => {
        const alsoIn = [...article.alsoIn];
        for (const other of article.story ? stories : []) {
          if (other.story !== article.story) continue;
          for (const link of storySources(other)) {
            if (link.name !== article.source && !alsoIn.some(({ name }) => name === link.name)) alsoIn.push(link);
          }
        }
        if (alsoIn.length === article.alsoIn.length) return article;
        return { ...article, alsoIn, score: (article.score / coverage(article.alsoIn.length)) * coverage(alsoIn.length) };
      })
      .sort((a, b) => b.score - a.score),
  );
}

export interface Candidate {
  id: number;
  url: string;
  section: Section["id"];
  source: string;
  official: boolean;
  title: string;
  excerpt?: string;
  /** Its kind is not known yet. */
  isNew: boolean;
}

/** The items worth judging: those with a chance to be shown. */
export function selectCandidates(sections: Article[][], judged: Judgement | undefined): Candidate[] {
  const seen = new Set<string>();
  return sections
    .flatMap((articles) => articles.slice(0, CANDIDATES_PER_SECTION))
    .filter(({ url }) => !seen.has(url) && seen.add(url))
    .map(({ url, section, source, official, title, excerpt }, index) => ({
      id: index + 1,
      url,
      section,
      source,
      official,
      title,
      excerpt,
      isNew: judged?.kinds[url] === undefined,
    }));
}

/** One line per item, under the name of its section. An asterisk marks those whose kind is missing. */
export function listCandidates(candidates: Candidate[]): string {
  let section = "";
  return candidates
    .map(({ id, isNew, source, title, excerpt, ...candidate }) => {
      const heading = candidate.section === section ? "" : `\n## ${candidate.section}\n`;
      section = candidate.section;
      return `${heading}${id}${isNew ? "*" : ""} | ${source} | ${title}${excerpt ? ` | ${excerpt}` : ""}`;
    })
    .join("\n");
}

/** Turns an answer that uses the numbers of the list into one that uses URLs. */
export function readAnswer(answer: unknown, candidates: Candidate[]): { judgement: Judgement; problems: string[] } {
  const byId = new Map(candidates.map((candidate) => [String(candidate.id), candidate]));
  const url = (id: string) => byId.get(id)!.url;
  const withTextIds =
    isRecord(answer) && Array.isArray(answer.groups)
      ? { ...answer, groups: answer.groups.map((group) => (Array.isArray(group) ? group.map(String) : group)) }
      : answer;
  const { judgement, problems } = readJudgement(withTextIds, byId);
  const plain = candidates.filter(({ isNew }) => isNew).map((candidate) => [candidate.url, null]);
  return {
    problems,
    judgement: {
      groups: judgement.groups.map((ids) => ids.map(url)),
      kinds: {
        ...Object.fromEntries(plain),
        ...Object.fromEntries(Object.entries(judgement.kinds).map(([id, kind]) => [url(id), kind])),
      },
    },
  };
}
