export const LANGUAGES = { ca: "en catalán", en: "en inglés" };

const TIME_ZONE = "Europe/Madrid";

const dateTime = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: TIME_ZONE,
});

export const formatDateTime = (timestamp: number) => dateTime.format(timestamp);

const day = new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", timeZone: "UTC" });

/** "2026-12-19" → "Sábado 19" */
export function formatDay(date: string): string {
  const label = day.format(new Date(`${date}T12:00:00Z`)).replace(",", "");
  return label.charAt(0).toUpperCase() + label.slice(1);
}

const time = new Intl.DateTimeFormat("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: TIME_ZONE });
const localDay = new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", timeZone: TIME_ZONE });

export const formatTime = (timestamp: number) => time.format(timestamp);

/** "sábado 19, de 09:00 a 19:59", or both days when they differ. */
export function formatPeriod(from: number, to: number): string {
  const [first, last] = [from, to].map((timestamp) => localDay.format(timestamp).replace(",", ""));
  return first === last
    ? `${first}, de ${formatTime(from)} a ${formatTime(to)}`
    : `del ${first} a las ${formatTime(from)} al ${last} a las ${formatTime(to)}`;
}

const today = new Intl.DateTimeFormat("es-ES", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: TIME_ZONE,
});

/** "Martes, 22 de diciembre de 2026" */
export function formatToday(timestamp: number): string {
  const label = today.format(timestamp);
  return label.charAt(0).toUpperCase() + label.slice(1);
}
