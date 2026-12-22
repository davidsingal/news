import { afterEach, describe, expect, it, vi } from "vitest";
import { joinJudgements, type Judgement, readAnswer, readJudgement, selectCandidates, storyKeys } from "../lib/judgement.ts";
import { buildNews } from "../lib/news.ts";
import { mergeStories } from "../lib/rank.ts";
import { publishAnswer } from "../lib/refresh.ts";
import { SECTIONS } from "../lib/sections.ts";
import type { Snapshot } from "../lib/snapshot.ts";
import type { Article, Section } from "../lib/types.ts";

const store = vi.hoisted(() => new Map<string, string>());
vi.mock("@vercel/blob", () => ({
  BlobNotFoundError: class extends Error {},
  get: async (path: string) => ({ stream: new Response(store.get(path)).body }),
  put: async (path: string, content: string) => void store.set(path, content),
}));

const NOW = Date.UTC(2026, 11, 22, 12);
const known = new Map([
  ["a", { source: "A", official: false }],
  ["b", { source: "B", official: false }],
  ["c", { source: "C", official: false }],
  ["town1", { source: "Town 1", official: true }],
  ["town2", { source: "Town 2", official: true }],
]);
const groups = (...list: string[][]): Judgement => ({ groups: list, kinds: {} });

describe("readJudgement", () => {
  it("keeps what is valid and explains the rest", () => {
    const { judgement, problems } = readJudgement(
      {
        groups: [["a", "b"], ["b", "c"], ["c"], ["c", "ghost"], ["town1", "town2"], "c"],
        kinds: { a: "opinion", b: "toString", ghost: "live", c: null },
      },
      known,
    );
    expect(judgement).toEqual({ groups: [["a", "b"]], kinds: { a: "opinion", c: null } });
    expect(problems).toHaveLength(7);
  });

  it("rejects a group that is a whole topic", () => {
    const many = new Map(Array.from({ length: 16 }, (_, i) => [`${i}`, { source: `${i}`, official: false }]));
    expect(readJudgement({ groups: [[...many.keys()]], kinds: {} }, many).judgement.groups).toEqual([]);
  });

  it("survives anything", () => {
    for (const value of [null, "x", [], {}, { groups: {}, kinds: [] }]) {
      expect(readJudgement(value, known)).toMatchObject({ judgement: { groups: [], kinds: {} }, problems: [expect.any(String)] });
    }
  });
});

describe("joinJudgements", () => {
  it("adds up groups that share an item and forgets old items", () => {
    expect(joinJudgements(groups(["a", "b", "old"]), groups(["b", "c"]), known).groups).toEqual([["a", "b", "c"]]);
    expect(joinJudgements(groups(["a", "old"]), groups(), known).groups).toEqual([]);
  });

  it("does not let two town halls meet through a third item", () => {
    expect(joinJudgements(groups(["town1", "a"]), groups(["a", "town2"]), known).groups).toEqual([]);
  });
});

it("reads the numbers of the list and marks the rest as plain news", () => {
  const candidate = { section: "nacional" as const, source: "A", official: false, title: "" };
  const answer = readAnswer({ groups: [[1, 2]], kinds: { "2": "live" } }, [
    { ...candidate, id: 1, url: "u1", isNew: true },
    { ...candidate, id: 2, url: "u2", isNew: true },
    { ...candidate, id: 3, url: "u3", isNew: false },
  ]);
  expect(answer).toEqual({ problems: [], judgement: { groups: [["u1", "u2"]], kinds: { u1: null, u2: "live" } } });
});

describe("a judged snapshot", () => {
  const section = (id: Section["id"], url: string): Section => ({
    id,
    title: "",
    description: "",
    halfLifeHours: 10,
    maxAgeHours: 48,
    sources: [{ name: url, url }],
  });
  const sections = [section("internacional", "world"), section("tecnologia", "tech")];
  const item = (url: string, title: string) => ({ url, title, publishedAt: NOW });
  const snapshot: Snapshot = {
    refreshedAt: NOW,
    sources: {
      world: { items: [item("w1", "Terremoto"), item("w2", "El Congreso limita los chips")], fetchedAt: NOW },
      tech: { items: [item("t1", "Congress cracks down on exports"), item("t2", "Un político habla")], fetchedAt: NOW },
    },
  };
  const urls = (judgement?: Judgement) =>
    buildNews(sections, { ...snapshot, judgement }).map(({ articles }) => articles.map(({ url }) => url));

  it("shows a story in one section only, with the publishers of the others", () => {
    expect(urls()).toEqual([["w1", "w2"], ["t1", "t2"]]);
    const news = buildNews(sections, { ...snapshot, judgement: groups(["w2", "t1"]) });
    expect(news.map(({ articles }) => articles.map(({ url }) => url))).toEqual([["w1"], ["t1", "t2"]]);
    expect(news[1]!.articles[0]!.alsoIn).toMatchObject([{ name: "world", url: "w2", title: "El Congreso limita los chips" }]);
  });

  it("lowers an item for its kind and says why", () => {
    const [world] = buildNews(sections, { ...snapshot, judgement: { groups: [], kinds: { w1: "filler" } } });
    expect(world!.articles.map(({ url }) => url)).toEqual(["w2", "w1"]);
    expect(world!.articles[1]!.topics).toEqual(["relleno"]);
  });

  it("asks only for the kind of the items not judged yet", () => {
    const news = buildNews(sections, snapshot).map(({ articles }) => articles);
    const candidates = selectCandidates(news, { groups: [], kinds: { w1: null } });
    expect(candidates.map(({ url, isNew }) => [url, isNew])).toEqual([["w1", false], ["w2", true], ["t1", true], ["t2", true]]);
  });
});

it("adds a judged story to what the rules grouped, whichever item leads", () => {
  const article = (url: string, title: string, score: number): Article => ({
    title, url, source: url, score, section: "nacional", viaGoogleNews: false, official: false, lang: "es", publishedAt: NOW, topics: [], alsoIn: [],
  });
  const items = [
    article("new", "Las cuestiones difíciles quedan para el final", 3),
    article("one", "El PP presidirá el Congreso y el Senado tras un acuerdo", 2),
    article("two", "El PP presidirá el Congreso y el Senado tras cerrar su acuerdo", 1),
  ];
  expect(mergeStories(items)).toHaveLength(2);
  const [story, ...rest] = mergeStories(items, storyKeys(groups(["one", "new"])));
  expect(rest).toEqual([]);
  expect(story!.alsoIn.map(({ name }) => name)).toEqual(["one", "two"]);
});

describe("publishAnswer", () => {
  afterEach(() => void vi.unstubAllEnvs());

  const [source] = SECTIONS.find(({ id }) => id === "nacional")!.sources;
  const item = (id: string) => ({ url: `https://example.com/${id}`, title: `Titular ${id}`, publishedAt: NOW });
  const prepare = (answeredAt: number) => {
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "x");
    vi.stubEnv("EXCHANGE_BLOB_READ_WRITE_TOKEN", "y");
    const saved: Snapshot = { refreshedAt: NOW, sources: { [source!.url]: { items: [item("uno"), item("dos")], fetchedAt: NOW } } };
    store.set("snapshot.json", JSON.stringify(saved));
    const judgement = { groups: [[item("uno").url, item("dos").url], ["https://evil.example/"]], kinds: {} };
    store.set("answer.json", JSON.stringify({ refreshedAt: answeredAt, judgement }));
  };
  const judged = () => (JSON.parse(store.get("snapshot.json")!) as Snapshot).judgement;

  it("saves only what refers to the current news", async () => {
    prepare(NOW);
    expect(await publishAnswer()).toMatchObject({ groups: 1, problems: [expect.any(String)] });
    expect(judged()?.groups).toEqual([[item("uno").url, item("dos").url]]);
  });

  it("ignores an answer about older news", async () => {
    prepare(NOW - 1);
    expect(await publishAnswer()).toBeUndefined();
    expect(judged()).toBeUndefined();
  });
});
