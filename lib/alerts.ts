import { parseFeed } from "./parse.ts";

const FEED_BASE = "https://www.aemet.es/documentos_d/eltiempo/prediccion/avisos/rss";
const TIMEOUT_MS = 6_000;

export type AlertLevel = "amarillo" | "naranja" | "rojo";
export type AlertZoneId = "venturada" | "tarragona";

/** Zones as AEMET assigns them on the forecast page of each town. */
export const ALERT_ZONES: { id: AlertZoneId; place: string; zone: string; code: string }[] = [
  { id: "venturada", place: "Venturada", zone: "Sierra de Madrid", code: "722801" },
  { id: "tarragona", place: "Tarragona", zone: "Litoral norte de Tarragona", code: "694303" },
];

export interface Alert {
  /** Undefined when AEMET changes its wording: the alert is shown as it comes. */
  level?: AlertLevel;
  title: string;
  from?: number;
  to?: number;
}

export interface ZoneAlerts {
  id: AlertZoneId;
  place: string;
  zone: string;
  url: string;
  /** False when AEMET could not be read, which is not the same as having no alerts. */
  ok: boolean;
  alerts: Alert[];
}

export interface AlertsResponse {
  checkedAt: number;
  zones: ZoneAlerts[];
}

const SEVERITY: Record<AlertLevel, number> = { rojo: 3, naranja: 2, amarillo: 1 };
const PHENOMENA: Record<string, string> = { Costeros: "Fenómenos costeros", Vientos: "Viento" };

function parsePeriod(text: string): { from?: number; to?: number } {
  const dates = [...text.matchAll(/(\d{2}):(\d{2}) (\d{2})-(\d{2})-(\d{4})[^()]*\(UTC([+-]\d+)?\)/g)].map(
    ([, hour, minute, day, month, year, offset]) =>
      Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour) - Number(offset ?? 0), Number(minute)),
  );
  return dates.length === 2 ? { from: dates[0], to: dates[1] } : {};
}

export function parseAlerts(xml: string, now: number): Alert[] {
  return parseFeed(xml, FEED_BASE)
    .filter(({ title }) => !/^estado completo/i.test(title))
    .map(({ title, excerpt }): Alert => {
      const match = /nivel (amarillo|naranja|rojo)\.\s*([^.]+)/i.exec(title);
      const phenomenon = match?.[2]?.trim();
      return {
        level: match?.[1]?.toLowerCase() as AlertLevel | undefined,
        title: phenomenon ? (PHENOMENA[phenomenon] ?? phenomenon) : title,
        ...parsePeriod(excerpt ?? ""),
      };
    })
    .filter(({ to }) => to === undefined || to > now)
    .sort(
      (a, b) =>
        (b.level ? SEVERITY[b.level] : 4) - (a.level ? SEVERITY[a.level] : 4) || (a.from ?? 0) - (b.from ?? 0),
    );
}

export async function getAlerts(): Promise<AlertsResponse> {
  const now = Date.now();
  const zones = await Promise.all(
    ALERT_ZONES.map(async ({ code, ...zone }): Promise<ZoneAlerts> => {
      const url = `https://www.aemet.es/es/eltiempo/prediccion/avisos?w=hoy&l=${code}`;
      try {
        const response = await fetch(`${FEED_BASE}/CAP_AFAZ${code}_RSS.xml`, {
          cache: "no-store",
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return { ...zone, url, ok: true, alerts: parseAlerts(await response.text(), now) };
      } catch (error) {
        console.error(`[alerts] ${zone.id}: ${String(error)}`);
        return { ...zone, url, ok: false, alerts: [] };
      }
    }),
  );
  return { checkedAt: now, zones };
}
