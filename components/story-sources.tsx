"use client";

import { useId, useState } from "react";
import { LANGUAGES } from "../lib/format.ts";
import type { SourceLink } from "../lib/types.ts";

interface Props {
  title: string;
  lang: string;
  heading: "h2" | "h3";
  sources: SourceLink[];
}

/** The headline of a story that several publishers tell: it opens the list of them, to choose one. */
export function StorySources({ title, lang, heading: Heading, sources }: Props) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <>
      <Heading lang={lang}>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          {title}
        </button>
      </Heading>
      <ul className="sources" id={id} hidden={!open}>
        {sources.map((source) => (
          <li key={source.url}>
            <a href={source.url} target="_blank" rel="noopener noreferrer" aria-describedby="new-tab">
              <strong>{source.name}</strong> <span lang={source.lang}>{source.title}</span>
            </a>
            {source.lang !== "es" && <small>{LANGUAGES[source.lang]}</small>}
            {source.viaGoogleNews && <small>vía Google News</small>}
          </li>
        ))}
      </ul>
    </>
  );
}
