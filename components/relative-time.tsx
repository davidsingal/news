"use client";

import { useEffect, useState } from "react";

const formatter = new Intl.RelativeTimeFormat("es", { numeric: "auto", style: "short" });

function relative(timestamp: number): string {
  const minutes = Math.round((timestamp - Date.now()) / 60_000);
  if (minutes > -1) return "ahora";
  if (minutes > -60) return formatter.format(minutes, "minute");
  if (minutes > -60 * 24) return formatter.format(Math.round(minutes / 60), "hour");
  return formatter.format(Math.round(minutes / 1440), "day");
}

/** Pages are cached, so the age is computed in the browser. `absolute` is the server fallback. */
export function RelativeTime({ timestamp, absolute }: { timestamp: number; absolute: string }) {
  const [label, setLabel] = useState(absolute);

  useEffect(() => {
    const update = () => setLabel(relative(timestamp));
    update();
    const timer = setInterval(update, 60_000);
    return () => clearInterval(timer);
  }, [timestamp]);

  return (
    <time dateTime={new Date(timestamp).toISOString()} title={absolute}>
      {label}
    </time>
  );
}
