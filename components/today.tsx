"use client";

import { useEffect, useState } from "react";
import { formatToday } from "../lib/format.ts";

/** The page may be an old cached copy, so the browser corrects the date. */
export function Today({ rendered }: { rendered: string }) {
  const [label, setLabel] = useState(rendered);
  useEffect(() => setLabel(formatToday(Date.now())), []);
  return <p className="today">{label}</p>;
}
