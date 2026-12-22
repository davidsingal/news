"use client";

import { useState } from "react";

/** On a phone, only today and the weekend show until asked for the rest. Wider screens always show all. */
export function CollapsibleDays({ total, children }: { total: number; children: React.ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className={expanded ? "days" : "days collapsed"}>
      {children}
      <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {expanded ? "Ver menos días" : `Ver los ${total} días`}
      </button>
    </div>
  );
}
