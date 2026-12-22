"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export function SectionNav({ sections }: { sections: { id: string; title: string }[] }) {
  const pathname = usePathname();
  const list = useRef<HTMLUListElement>(null);

  // On a phone the menu scrolls sideways: bring the current section into view, with the end of the previous one.
  useEffect(() => {
    const current = list.current?.querySelector<HTMLElement>("[aria-current]");
    list.current?.scrollTo({ left: current ? current.offsetLeft - 48 : 0 });
  }, [pathname]);

  return (
    <nav className="section-nav" aria-label="Secciones">
      <ul ref={list}>
        {sections.map(({ id, title }) => {
          const href = `/seccion/${id}`;
          return (
            <li key={id}>
              <Link href={href} aria-current={pathname === href ? "page" : undefined}>
                {title}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
