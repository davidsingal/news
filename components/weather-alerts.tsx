"use client";

import { useEffect, useState } from "react";
import type { Alert, AlertsResponse, AlertZoneId, ZoneAlerts } from "../lib/alerts.ts";
import { formatPeriod, formatTime } from "../lib/format.ts";

const REFRESH_MS = 5 * 60_000;
const AEMET_ALERTS = "https://www.aemet.es/es/eltiempo/prediccion/avisos";

type State = { status: "loading" | "error" } | { status: "ready"; data: AlertsResponse };

/** Read in the browser on purpose: the page itself may be an old cached copy. */
export function WeatherAlerts({ only }: { only?: AlertZoneId }) {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    let lastLoad = 0;
    const load = async () => {
      lastLoad = Date.now();
      try {
        const response = await fetch("/api/alerts", { signal: AbortSignal.timeout(15_000) });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = (await response.json()) as AlertsResponse;
        setState({ status: "ready", data });
      } catch {
        setState({ status: "error" });
      }
    };
    const refresh = () => {
      if (document.visibilityState === "visible" && Date.now() - lastLoad >= REFRESH_MS) void load();
    };
    void load();
    const timer = setInterval(refresh, 60_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  const zones = state.status === "ready" ? state.data.zones.filter(({ id }) => !only || id === only) : [];
  return (
    <section className="alerts" aria-label="Avisos meteorológicos de AEMET" aria-live="polite">
      {state.status === "loading" && <p className="alerts-note">Consultando los avisos de AEMET…</p>}
      {state.status === "error" && <Unavailable url={AEMET_ALERTS} />}
      {zones.map((zone) => (
        <Zone key={zone.id} zone={zone} />
      ))}
      {state.status === "ready" && (
        <p className="alerts-note" aria-live="off">
          Avisos de AEMET, consultados a las {formatTime(state.data.checkedAt)}.
        </p>
      )}
      <noscript>
        <a href={AEMET_ALERTS}>Ver los avisos en AEMET</a>
      </noscript>
    </section>
  );
}

function Unavailable({ url }: { url: string }) {
  return (
    <p className="alert-unavailable">
      No se han podido consultar los avisos. <a href={url}>Míralos en AEMET</a>
    </p>
  );
}

function Zone({ zone }: { zone: ZoneAlerts }) {
  return (
    <div className={zone.ok && zone.alerts.length === 0 ? "alert-zone quiet" : "alert-zone"}>
      <h2>
        <a href={zone.url} target="_blank" rel="noopener noreferrer" aria-describedby="new-tab">
          {zone.place}
        </a>{" "}
        <small>{zone.zone}</small>
      </h2>
      {!zone.ok && <Unavailable url={zone.url} />}
      {zone.ok && zone.alerts.length === 0 && <p>Sin avisos</p>}
      {zone.alerts.length > 0 && (
        <ul>
          {zone.alerts.map((alert) => (
            <AlertItem key={`${alert.title}-${alert.from}-${alert.level}`} alert={alert} />
          ))}
        </ul>
      )}
    </div>
  );
}

function AlertItem({ alert }: { alert: Alert }) {
  const { level, title, from, to } = alert;
  return (
    <li>
      <span className={`level ${level ?? ""}`}>{level ?? "aviso"}</span>
      <span>
        <strong>{title}</strong>
        {from !== undefined && to !== undefined && <> {formatPeriod(from, to)}</>}
      </span>
    </li>
  );
}
