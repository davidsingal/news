import type { Section } from "./types.ts";

const googleNews = (query: string) =>
  `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=es&gl=ES&ceid=ES:es`;

/** Single place to personalise the site: sections, sources, weights and keywords. */
export const SECTIONS: Section[] = [
  {
    id: "venturada",
    title: "Venturada y Sierra Norte",
    description: "Venturada, sus pueblos vecinos y la Sierra Norte de Madrid",
    halfLifeHours: 48,
    maxAgeHours: 24 * 21,
    keywords:
      /\b(venturada|cotos de monterrey|sierra norte|redueña|cabanillas de la sierra|guadalix|pedrezuela|el molar|el vellón|torrelaguna|la cabrera|lozoyuela|buitrago|navalafuente|valdemanco|bustarviejo|autovía a-1)\b/i,
    exclude: /fotocasa|idealista|resultados? .*elecciones|elecciones generales|\baemet\b|agencia estatal de meteorología/i,
    sources: [
      { name: "Venturada.org", url: "https://venturada.org/feed/", weight: 1.1 },
      { name: "Senda Norte", url: "https://www.sendanorte.es/feed/" },
      { name: "Madrid Norte 24 horas", url: "https://www.madridnorte24horas.com/rss/", onlyKeywords: true },
      { name: "Crónica Norte", url: "https://www.cronicanorte.es/feed", onlyKeywords: true },
      { name: "Google News", url: googleNews("Venturada when:21d"), aggregator: true, onlyKeywords: true, excerpt: false },
    ],
  },
  {
    id: "tarragona",
    title: "Tarragona",
    description: "La ciudad, el puerto y la costa donde está el barco",
    halfLifeHours: 24,
    maxAgeHours: 24 * 5,
    keywords:
      /\b(port de tarragona|puerto de tarragona|nàutic|náutico|serrallo|moll de|amarres?|amarradors?|temporal|costa daurada|autoritat portuària|autoridad portuaria)/i,
    sources: [
      { name: "Diari de Tarragona", url: "https://www.diaridetarragona.com/rss/tarragona", weight: 1.1 },
      { name: "Tarragona Digital", url: "https://tarragonadigital.com/rss", lang: "ca" },
    ],
  },
  {
    id: "nacional",
    title: "España",
    description: "Actualidad nacional",
    halfLifeHours: 12,
    maxAgeHours: 48,
    sources: [
      { name: "El País", url: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/espana/portada" },
      { name: "El Mundo", url: "https://e00-elmundo.uecdn.es/elmundo/rss/espana.xml" },
      { name: "elDiario.es", url: "https://www.eldiario.es/rss/politica/" },
      { name: "ABC", url: "https://www.abc.es/rss/2.0/espana/" },
      { name: "La Vanguardia", url: "https://www.lavanguardia.com/rss/politica.xml" },
    ],
  },
  {
    id: "internacional",
    title: "Internacional",
    description: "Qué pasa en el mundo",
    halfLifeHours: 12,
    maxAgeHours: 48,
    sources: [
      { name: "El País", url: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/internacional/portada" },
      { name: "El Mundo", url: "https://e00-elmundo.uecdn.es/elmundo/rss/internacional.xml" },
      { name: "BBC Mundo", url: "https://feeds.bbci.co.uk/mundo/rss.xml" },
      { name: "La Vanguardia", url: "https://www.lavanguardia.com/rss/internacional.xml" },
      { name: "BBC News", url: "https://feeds.bbci.co.uk/news/world/rss.xml", lang: "en", weight: 0.9 },
    ],
  },
  {
    id: "futbol",
    title: "Fútbol",
    description: "Liga, Europa y selección",
    halfLifeHours: 10,
    maxAgeHours: 48,
    sources: [
      { name: "AS", url: "https://feeds.as.com/mrss-s/pages/as/site/as.com/section/futbol/portada" },
      { name: "Mundo Deportivo", url: "https://www.mundodeportivo.com/rss/futbol" },
      { name: "El Mundo", url: "https://e00-elmundo.uecdn.es/elmundodeporte/rss/futbol.xml" },
    ],
  },
  {
    id: "nautica",
    title: "Náutica",
    description: "Vela, puertos y vida a bordo",
    halfLifeHours: 60,
    maxAgeHours: 24 * 14,
    keywords: /\b(mediterráneo|tarragona|catalunya|cataluña|amarres?|salvamento|normativa|patrón|itb|seguridad)\b/i,
    sources: [
      { name: "Gaceta Náutica", url: "https://www.gacetanautica.es/rss", weight: 1.1 },
      { name: "Panorama Náutico", url: "https://www.panoramanautico.com/feed", weight: 1.1 },
      { name: "Yachting World", url: "https://www.yachtingworld.com/feed", lang: "en" },
      { name: "Yachting Monthly", url: "https://www.yachtingmonthly.com/feed", lang: "en", weight: 0.9 },
      { name: "Sail-World", url: "https://www.sail-world.com/rss/", lang: "en", weight: 0.8 },
    ],
  },
  {
    id: "tecnologia",
    title: "Tecnología",
    description: "Producto, ciencia e industria",
    halfLifeHours: 18,
    maxAgeHours: 72,
    sources: [
      { name: "El País Tecnología", url: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/tecnologia/portada" },
      { name: "Xataka", url: "https://www.xataka.com/feedburner.xml" },
      { name: "Ars Technica", url: "https://feeds.arstechnica.com/arstechnica/index", lang: "en" },
      { name: "The Verge", url: "https://www.theverge.com/rss/index.xml", lang: "en" },
    ],
  },
  {
    id: "programacion",
    title: "Programación",
    description: "Lenguajes, herramientas y avances para desarrollar",
    halfLifeHours: 36,
    maxAgeHours: 24 * 10,
    keywords: /\b(typescript|javascript|node(\.js)?|next\.js|react|vite|docker|pnpm|postgres|claude code|llms?)\b/i,
    exclude: /\b(alpha|beta|nightly|canary|release candidate)\b|-rc\.?\d/i,
    sources: [
      { name: "Hacker News", url: "https://hnrss.org/frontpage?points=150", lang: "en", excerpt: false },
      { name: "InfoQ", url: "https://feed.infoq.com/", lang: "en" },
      { name: "GitHub Blog", url: "https://github.blog/feed/", lang: "en" },
      { name: "Lobsters", url: "https://lobste.rs/rss", lang: "en", weight: 0.8, excerpt: false },
      { name: "TypeScript", url: "https://devblogs.microsoft.com/typescript/feed/", lang: "en", weight: 1.3 },
      { name: "Node.js", url: "https://nodejs.org/en/feed/blog.xml", lang: "en", weight: 0.8 },
      { name: "Next.js", url: "https://nextjs.org/feed.xml", lang: "en", weight: 1.2 },
      { name: "React", url: "https://react.dev/rss.xml", lang: "en", weight: 1.2 },
    ],
  },
];

export const getSection = (id: string) => SECTIONS.find((section) => section.id === id);
