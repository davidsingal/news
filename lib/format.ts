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
