import Link from "next/link";
import { formatDay } from "../lib/format.ts";
import { type ForecastDay, getForecast } from "../lib/forecast.ts";
import { CollapsibleDays } from "./collapsible-days.tsx";

const AEMET_COAST =
  "https://www.aemet.es/es/eltiempo/prediccion/maritima?opc1=0&opc2=martot&opc3=1&area=cat1";
const PORTUS = "https://portus.puertos.es/";

const metres = new Intl.NumberFormat("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const whole = (value: number | undefined, unit = "") => (value === undefined ? "–" : `${Math.round(value)}${unit}`);

function Row({ day, isToday }: { day: ForecastDay; isToday: boolean }) {
  return (
    <tr className={day.isWeekend ? "weekend" : isToday ? undefined : "extra"}>
      <th scope="row">{formatDay(day.date)}</th>
      <td>
        {day.waveMetres === undefined ? (
          "–"
        ) : (
          <>
            {day.seaState} <small>{metres.format(day.waveMetres)} m, cada {whole(day.wavePeriod, " s")}</small>
          </>
        )}
      </td>
      <td>
        {whole(day.windKnots, " kn")} {day.windFrom} <small>rachas {whole(day.gustKnots)}</small>
      </td>
      <td>{day.sky}</td>
      <td>{whole(day.rainProbability, " %")}</td>
      <td>
        {whole(day.maxTemperature, "°")} <small>{whole(day.minTemperature, "°")}</small>
      </td>
    </tr>
  );
}

export async function SeaForecast() {
  const forecast = await getForecast();
  if (!forecast) return null;
  const { days, seaTemperature } = forecast;
  return (
    <section className="forecast" aria-labelledby="forecast">
      <h2 id="forecast">Mar y tiempo en Tarragona</h2>
      <CollapsibleDays total={days.length}>
        <div className="scroll" tabIndex={0} role="region" aria-labelledby="forecast">
          <table>
            <thead>
              <tr>
                <th scope="col">Día</th>
                <th scope="col">Mar</th>
                <th scope="col">Viento</th>
                <th scope="col">Cielo</th>
                <th scope="col">Lluvia</th>
                <th scope="col">Temperatura</th>
              </tr>
            </thead>
            <tbody>
              {days.map((day, index) => (
                <Row key={day.date} day={day} isToday={index === 0} />
              ))}
            </tbody>
          </table>
        </div>
      </CollapsibleDays>
      <p className="note">
        {seaTemperature !== undefined && <>Agua a {whole(seaTemperature, "°")}. </>}
        Máximos del día según el modelo de <a href="https://open-meteo.com/">Open-Meteo</a>. Antes de salir a navegar,
        consulta el aviso oficial de <a href={AEMET_COAST}>AEMET para la costa</a> y las boyas de{" "}
        <a href={PORTUS}>Puertos del Estado</a>.
      </p>
    </section>
  );
}

/** Next Friday to Sunday, or what is left of the current weekend. */
export async function WeekendForecast() {
  const forecast = await getForecast();
  const weekend = forecast?.days.filter((day) => day.isWeekend) ?? [];
  // On a Saturday the window also reaches next Friday: keep consecutive days only.
  const days = weekend.filter((day, index) => index === 0 || isNextDay(weekend[index - 1]!.date, day.date));
  if (days.length === 0) return null;
  return (
    <section className="weekend-forecast" aria-labelledby="weekend">
      <h2 id="weekend">
        <Link href="/seccion/tarragona">Fin de semana en Tarragona</Link>
      </h2>
      <ul>
        {days.map((day) => (
          <li key={day.date}>
            <strong>{formatDay(day.date)}</strong> {day.sky.toLowerCase()}, {whole(day.maxTemperature, "°")}.{" "}
            {day.seaState && `${day.seaState}, `}viento{" "}
            <span className="nowrap">
              {whole(day.windKnots, " kn")} {day.windFrom}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const isNextDay = (previous: string, date: string) => Date.parse(date) - Date.parse(previous) === 86_400_000;
