import { describe, expect, it } from "vitest";
import { groupStories, limitPerSource, mergeStories, pickHighlights, toArticles } from "../lib/rank.ts";
import { SECTIONS } from "../lib/sections.ts";
import type { Article, RawItem, Section, SectionId } from "../lib/types.ts";
import { measure } from "./measure.ts";

const publisher = (name: string) => ({ name, url: "", title: "", lang: "es" as const, viaGoogleNews: false });

const NOW = Date.UTC(2026, 11, 17, 12);
const HOUR = 3_600_000;

const section: Section = {
  id: "venturada",
  title: "",
  description: "",
  halfLifeHours: 10,
  maxAgeHours: 48,
  keywords: /venturada/i,
  exclude: /fotocasa/i,
  sources: [],
};
const item = (title: string, hours = 1): RawItem => ({
  title,
  url: `https://example.com/${encodeURIComponent(title)}`,
  publishedAt: NOW - hours * HOUR,
});
const article = (title: string, score: number, id: SectionId = "nacional", source = "A"): Article => ({
  title,
  url: `https://${source}.example/${encodeURIComponent(title)}`,
  source,
  viaGoogleNews: false,
  official: false,
  lang: "es",
  section: id,
  publishedAt: NOW,
  score,
  topics: [],
  alsoIn: [],
});

describe("toArticles", () => {
  const source = { name: "S", url: "https://example.com" };

  it("drops old, far-future and excluded items", () => {
    const items = [item("old", 49), item("future", -5), item("Terreno - Fotocasa"), item("ok")];
    expect(toArticles(items, source, section, NOW).map((a) => a.title)).toEqual(["ok"]);
  });

  it("filters by keyword only when the source asks for it", () => {
    const items = [item("Otra cosa"), item("Venturada en fiestas")];
    expect(toArticles(items, source, section, NOW)).toHaveLength(2);
    expect(toArticles(items, { ...source, onlyKeywords: true }, section, NOW)).toHaveLength(1);
  });

  it("credits the real publisher of aggregated items", () => {
    const [result] = toArticles(
      [{ ...item("Titular - La Voz"), publisher: "La Voz" }],
      { ...source, aggregator: true },
      section,
      NOW,
    );
    expect(result).toMatchObject({ title: "Titular", source: "La Voz", viaGoogleNews: true });
  });
});

describe("mergeStories", () => {
  it("merges the same story and links every publisher", () => {
    const [lead, ...rest] = mergeStories([
      article("Muere un militar tras volcar un vehículo en Valladolid", 1, "nacional", "A"),
      article("Un militar muere al volcar su vehículo en unas maniobras en Valladolid", 0.8, "nacional", "B"),
    ]);
    expect(rest).toHaveLength(0);
    expect(lead?.source).toBe("A");
    expect(lead?.alsoIn.map((other) => other.name)).toEqual(["B"]);
    expect(lead?.score).toBeGreaterThan(1);
  });

  it("keeps different stories apart", () => {
    const stories = [article("El Congreso aprueba los presupuestos", 1), article("El Congreso debate la vivienda", 1)];
    expect(mergeStories(stories)).toHaveLength(2);
  });
});

it("never merges notices of different town halls", () => {
  const notice = (source: string) => ({ ...article("Programación Navidad 2026/2027", 1, "venturada", source), official: true });
  expect(mergeStories([notice("A"), notice("B")])).toHaveLength(2);
  expect(mergeStories([notice("A"), { ...notice("B"), official: false }])).toHaveLength(1);
});

describe("limitPerSource", () => {
  const titles = (items: Article[]) => limitPerSource(items, 1).map(({ title }) => title);

  it("lets another source go before what exceeds the limit", () => {
    expect(titles([article("uno", 3), article("dos", 2), article("tres", 1.5, "nacional", "B")])).toEqual(["uno", "tres", "dos"]);
  });

  it("keeps a strong item ahead of a much weaker one of another source", () => {
    expect(titles([article("uno", 3), article("dos", 2), article("tres", 0.4, "nacional", "B")])).toEqual(["uno", "dos", "tres"]);
  });
});

describe("grouping of real headlines", () => {
  const { found, missed, wrong } = measure();

  it("never merges different stories", () => {
    expect(wrong).toEqual([]);
  });

  it("finds at least as many repeated stories as when the rules were tuned", () => {
    expect(found.length).toBeGreaterThanOrEqual(19);
    expect(found.length + missed.length).toBe(35);
  });
});

it("ignores the words of the topic of the day", () => {
  const topic = ["Uno", "Dos", "Tres", "Cuatro", "Cinco", "Seis"].map((name) =>
    article(`${name} opina del indulto al fiscal general del Gobierno`, 1),
  );
  expect(groupStories(topic)).toHaveLength(6);
});

it("lowers greetings and live blogs", () => {
  const labels = (id: SectionId, title: string) =>
    SECTIONS.find((s) => s.id === id)!.topics!.filter(({ match }) => match.test(title)).map(({ label }) => label);
  expect(labels("venturada", "¡Feliz Navidad, Redueña!")).toEqual(["felicitaciones"]);
  expect(labels("venturada", "Programación de Navidad")).toEqual([]);
  expect(labels("nacional", "Última hora sobre la actualidad política, en directo")).toEqual(["directos"]);
});

describe("topics", () => {
  const source = { name: "S", url: "https://example.com" };
  const topics = [
    { label: "obras", match: /obras/i, factor: 2 },
    { label: "agua", match: /agua/i, factor: 1.5 },
    { label: "pleno", match: /pleno/i, factor: 0.4 },
  ];
  // One item per call, so that the position does not affect the comparison.
  const score = (title: string) => toArticles([item(title)], source, { ...section, topics }, NOW)[0]!;

  it("applies the strongest boost and the strongest penalty", () => {
    const base = score("Nada").score;
    expect(score("Obras del agua").score).toBeCloseTo(base * 2);
    expect(score("Pleno").score).toBeCloseTo(base * 0.4);
    expect(score("Pleno sobre obras").score).toBeCloseTo(base * 0.8);
  });

  it("records which topics matched", () => {
    expect(score("Obras del agua").topics).toEqual(["obras", "agua"]);
  });
});

it("matches section topics as whole words with accents", () => {
  const local = SECTIONS.find(({ id }) => id === "venturada")!;
  const labels = (title: string) =>
    local.topics!.filter(({ match }) => match.test(title)).map(({ label }) => label);
  expect(labels("Nuevos horarios líneas 191 y 193 autobuses")).toEqual(["servicios y sucesos"]);
  expect(labels("Comienzan las obras en Venturada")).toEqual(["Venturada", "servicios y sucesos"]);
  expect(labels("Cuentacuentos")).toEqual(["niños pequeños"]);
  expect(labels("Sala Joven Cotos")).toEqual(["otras edades"]);
  expect(labels("Maniobras")).toEqual([]);
});

it("tells useful nautical news from distant regattas", () => {
  const { topics } = SECTIONS.find(({ id }) => id === "nautica")!;
  const labels = (title: string) => topics!.filter(({ match }) => match.test(title)).map(({ label }) => label);
  expect(labels("Puerto de Maó: dragado tras hallar menos calado")).toEqual(["seguridad y avisos"]);
  expect(labels("How to anchor safely in a gale")).toEqual(["seguridad y avisos", "mantenimiento y maniobra"]);
  expect(labels("No bowsprit? How to fly an asymmetric spinnaker")).toEqual(["mantenimiento y maniobra", "velero pequeño"]);
  expect(labels("J/70 Winter Series in Turkiye")).toEqual(["regatas"]);
});

it("recognises what matters for a weekend on the boat", () => {
  const { topics } = SECTIONS.find(({ id }) => id === "tarragona")!;
  const labels = (title: string) => topics!.filter(({ match }) => match.test(title)).map(({ label }) => label);
  expect(labels("Qué hacer en Tarragona este fin de semana, del 18 al 20 de diciembre")).toEqual([
    "guía del fin de semana",
    "planes en familia",
  ]);
  expect(labels("El viento ganará fuerza en Tarragona")).toEqual(["mar y tiempo"]);
  expect(labels("Activitats familiars al Serrallo")).toEqual(["puerto y barco", "planes en familia"]);
  expect(labels("La oposición critica el presupuesto en el pleno")).toEqual(["política y empresa"]);
});

describe("pickHighlights", () => {
  const words = ["alfa", "bravo", "charlie", "delta", "eco", "foxtrot", "golf", "hotel", "india", "julieta"];
  const full = SECTIONS.map(({ id }) => words.map((word, i) => article(`${id} ${word} noticia`, 1 - i * 0.05, id)));

  it("returns five stories, each from a different section", () => {
    const picked = pickHighlights(full);
    expect(picked).toHaveLength(5);
    expect(new Set(picked.map((a) => a.section)).size).toBe(5);
  });

  it("does not favour the sections that come first", () => {
    const last = full.at(-1)!;
    const covered = { ...last[0]!, alsoIn: [publisher("B")] };
    expect(pickHighlights([...full.slice(0, -1), [covered, ...last.slice(1)]])[0]?.title).toBe(covered.title);
  });

  it("opens with the story most publishers carry", () => {
    const big = { ...article("Gran noticia nacional", 0.5), alsoIn: [1, 2, 3].map((n) => publisher(`${n}`)) };
    expect(pickHighlights([[article("Agenda local", 2, "venturada")], [big]])[0]?.title).toBe(big.title);
  });

  it("copes with empty sections", () => {
    expect(pickHighlights([[], []])).toEqual([]);
  });
});
