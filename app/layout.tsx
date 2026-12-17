import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import Link from "next/link";
import { SignalFlag } from "../components/signal-flag.tsx";
import { SECTIONS } from "../lib/sections.ts";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });

export const metadata: Metadata = {
  metadataBase: new URL("https://news.davidsingal.com"),
  title: { default: "Noticias de hoy", template: "%s · Noticias" },
  description: "Venturada, Tarragona, España, el mundo, fútbol, náutica, tecnología y programación.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0c1622" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={archivo.variable}>
      <body>
        <a className="skip" href="#contenido">
          Saltar al contenido
        </a>
        <header className="masthead">
          <Link href="/" className="brand">
            Noticias
          </Link>
          <nav aria-label="Secciones">
            <ul>
              {SECTIONS.map(({ id, title }) => (
                <li key={id}>
                  <Link href={`/seccion/${id}`}>
                    <SignalFlag section={id} />
                    {title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </header>
        <main id="contenido">{children}</main>
      </body>
    </html>
  );
}
