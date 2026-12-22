import { describe, expect, it } from "vitest";
import { addTexts, checkTexts, joinTexts, listPending, readTexts, selectPending, type StoryText, toLink } from "../lib/texts.ts";
import type { Article } from "../lib/types.ts";

const article = (url: string, extra: Partial<Article> = {}): Article => ({
  title: `Title ${url}`,
  url,
  source: `Publisher ${url}`,
  section: "nacional",
  viaGoogleNews: false,
  official: false,
  lang: "es",
  publishedAt: 0,
  score: 1,
  topics: [],
  alsoIn: [],
  ...extra,
});
const shared = (...others: Article[]) => article("a", { alsoIn: others.map(toLink) });
const text = (...from: string[]): StoryText => ({ title: `Texto de ${from}`, from, version: 1 });

describe("selectPending", () => {
  it("asks for the stories of several publishers and those in other languages", () => {
    const stories = selectPending([article("es"), article("en", { lang: "en" }), shared(article("b"))]);
    expect(stories.map(({ sources }) => sources.map(({ url }) => url))).toEqual([["en"], ["a", "b"]]);
  });

  it("counts once the publishers that link to the same page", () => {
    const linked = { ...toLink(article("a")), name: "Lobsters" };
    expect(selectPending([article("a", { alsoIn: [linked] })])).toEqual([]);
    expect(selectPending([article("a", { lang: "en", alsoIn: [linked] })])[0]!.sources).toHaveLength(1);
  });

  it("asks again only when the publishers change", () => {
    const stories = [shared(article("b"))];
    expect(selectPending(stories, [text("b", "a")])).toEqual([]);
    expect(selectPending(stories, [text("a", "c")])).toHaveLength(1);
    expect(selectPending(stories, [{ ...text("a", "b"), version: 0 }])).toHaveLength(1);
  });

  it("writes from five publishers at most, first those with a summary", () => {
    const others = ["b", "c", "d", "e", "f"].map((url) => article(url, { excerpt: url === "f" ? "Summary" : undefined }));
    const [story] = selectPending([shared(...others)]);
    expect(story!.sources.map(({ url }) => url)).toEqual(["f", "a", "b", "c", "d"]);
  });
});

describe("addTexts", () => {
  const shown = (story: Article, ...texts: StoryText[]) => addTexts([story], texts)[0]!.text?.title;

  it("leaves a story in Spanish of one publisher as published", () => {
    expect(shown(article("a"), text("a"))).toBeUndefined();
  });

  it("keeps the text of a story when its publishers change", () => {
    expect(shown(shared(article("c")), text("a", "b"))).toBe("Texto de a,b");
  });

  it("does not use the translation of another publisher", () => {
    expect(shown(shared(article("b", { lang: "en" })), text("b"))).toBeUndefined();
  });
});

describe("readTexts", () => {
  const english = article("en", { lang: "en", title: "Company raises $1.5bn", excerpt: "It had 2,300 workers" });
  const read = (title: unknown, excerpt?: unknown, story = english) =>
    readTexts({ 1: { title, excerpt } }, [{ sources: [toLink(story)] }]);

  it("accepts the figures of the source, also written in the Spanish way", () => {
    const { texts, problems } = read("Una empresa capta 1.500 millones de dólares", "Tenía 2.300 trabajadores");
    expect(problems).toEqual([]);
    expect(texts).toEqual([
      { title: "Una empresa capta 1.500 millones de dólares", excerpt: "Tenía 2.300 trabajadores", from: ["en"], version: 1 },
    ]);
  });

  it.each([
    ["a figure of its own", "Una empresa capta 1.600 millones", null],
    ["a link", "Más en https://example.com", null],
    ["HTML", "<b>Una empresa</b>", null],
    ["a long title", "a".repeat(161), null],
    ["a long excerpt", "Título", "a".repeat(321)],
    ["no title", "  ", null],
    ["something else", { a: 1 }, null],
  ])("rejects %s", (_, title, excerpt) => {
    expect(read(title, excerpt)).toMatchObject({ texts: [], problems: [expect.stringContaining("Story 1")] });
  });

  it("does not let it make up a summary", () => {
    expect(read("Título", "Resumen", article("en", { lang: "en" })).problems).toHaveLength(1);
  });

  it("keeps the valid texts and names the missing ones", () => {
    const story = { sources: [toLink(english)] };
    const { texts, problems } = readTexts({ 1: { title: "Título" }, 9: {} }, [story, story]);
    expect(texts).toHaveLength(1);
    expect(problems).toEqual(["Unknown story 9", "Story 2: the title is missing"]);
  });
});

it("checks again what comes from the exchange", () => {
  const known = new Map([["a", article("a")]]);
  const { texts, problems } = checkTexts(
    [text("a"), text("a", "ghost"), { ...text("a"), title: "Con 99 cifras" }, { from: "a" }, null],
    known,
  );
  expect(texts).toEqual([text("a")]);
  expect(problems).toHaveLength(4);
  expect(checkTexts(undefined, known)).toEqual({ texts: [], problems: [] });
});

it("replaces the texts of the same items and forgets the old ones", () => {
  const known = new Map([["a", 1], ["b", 1], ["c", 1]]);
  expect(joinTexts([text("a"), text("c"), text("gone")], [text("a", "b")], known)).toEqual([text("c"), text("a", "b")]);
});

it("lists what Claude has to do with each story", () => {
  const stories = selectPending([article("en", { lang: "en", excerpt: "Summary" }), shared(article("b"))]);
  expect(listPending(stories)).toBe(
    "## 1 translate\n- en | Publisher en | Title en | Summary\n\n## 2 combine, headline only\n- es | Publisher a | Title a\n- es | Publisher b | Title b",
  );
});
