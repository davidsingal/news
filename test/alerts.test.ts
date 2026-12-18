import { afterEach, describe, expect, it, vi } from "vitest";
import { getAlerts, parseAlerts } from "../lib/alerts.ts";
import { formatPeriod } from "../lib/format.ts";

const item = (title: string, description: string) =>
  `<item><title>${title}</title><description>${description}</description>
   <link>https://www.aemet.es/x.xml</link><pubDate>2026-12-18T10:15:18+00:00</pubDate></item>`;
const feed = (...items: string[]) => `<rss><channel><title>AEMET</title>${items.join("")}</channel></rss>`;

const SUMMARY = item("Estado completo de avisos para Litoral norte de Tarragona", "Fichero tar.gz");
const COAST = item(
  "Aviso. Nivel amarillo. Costeros. Litoral norte de Tarragona",
  "Aviso de costeros de nivel amarillo de 09:00 19-12-2026 CET (UTC+1) a 19:59 19-12-2026 CET (UTC+1).",
);
const WIND = item(
  "Aviso. Nivel naranja. Vientos. Litoral norte de Tarragona",
  "Aviso de rachas máximas de nivel naranja de 08:00 20-12-2026 CET (UTC+1) a 23:59 20-12-2026 CET (UTC+1).",
);
const NOW = Date.UTC(2026, 11, 18, 22);

describe("parseAlerts", () => {
  it("reads level, phenomenon and period, most severe first", () => {
    expect(parseAlerts(feed(SUMMARY, COAST, WIND), NOW)).toEqual([
      { level: "naranja", title: "Viento", from: Date.UTC(2026, 11, 20, 7), to: Date.UTC(2026, 11, 20, 22, 59) },
      {
        level: "amarillo",
        title: "Fenómenos costeros",
        from: Date.UTC(2026, 11, 19, 8),
        to: Date.UTC(2026, 11, 19, 18, 59),
      },
    ]);
  });

  it("honours summer time", () => {
    const summer = item("Aviso. Nivel rojo. Tormentas. Z", "de 12:00 01-07-2026 CEST (UTC+2) a 14:00 01-07-2026 CEST (UTC+2).");
    expect(parseAlerts(feed(summer), 0)[0]?.from).toBe(Date.UTC(2026, 6, 1, 10));
  });

  it("drops finished alerts and accepts a feed without any", () => {
    expect(parseAlerts(feed(SUMMARY, COAST), Date.UTC(2026, 11, 20))).toEqual([]);
    expect(parseAlerts(feed(), NOW)).toEqual([]);
  });

  it("still shows an alert whose wording it does not understand", () => {
    expect(parseAlerts(feed(item("Aviso especial de tsunami", "Texto libre")), NOW)).toEqual([
      { level: undefined, title: "Aviso especial de tsunami" },
    ]);
  });
});

describe("getAlerts", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("tells a failure apart from having no alerts", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", async (url: string) =>
      url.includes("722801") ? new Response("<html></html>") : new Response(feed(SUMMARY)),
    );
    const { zones } = await getAlerts();
    expect(zones.map(({ id, ok, alerts }) => [id, ok, alerts.length])).toEqual([
      ["venturada", false, 0],
      ["tarragona", true, 0],
    ]);
  });
});

it("formats periods within a day and across days", () => {
  expect(formatPeriod(Date.UTC(2026, 11, 19, 8), Date.UTC(2026, 11, 19, 18, 59))).toBe("sábado 19, de 09:00 a 19:59");
  expect(formatPeriod(Date.UTC(2026, 11, 19, 8), Date.UTC(2026, 11, 20, 8))).toBe(
    "del sábado 19 a las 09:00 al domingo 20 a las 09:00",
  );
});
