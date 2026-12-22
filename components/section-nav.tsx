"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function SectionNav({ sections }: { sections: { id: string; title: string }[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Secciones">
      <ul>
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
