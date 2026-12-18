import type { Section, Source } from "./types.ts";

const googleNews = (query: string) =>
  `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=es&gl=ES&ceid=ES:es`;

/** Whole-word match that understands accents. `*` stands for any ending. */
const words = (list: string) =>
  new RegExp(String.raw`(?<!\p{L})(?:${list.replaceAll("*", String.raw`\p{L}*`)})(?!\p{L})`, "iu");

const townHalls = (towns: [name: string, url: string][]): Source[] =>
  towns.map(([name, url]) => ({ name: `Ayto. de ${name}`, url, official: true }));

/** Single place to personalise the site: sections, sources, weights and keywords. */
export const SECTIONS: Section[] = [
  {
    id: "venturada",
    title: "Venturada y Sierra Norte",
    description: "Los pueblos de la A-1, de San Agustín del Guadalix a Buitrago del Lozoya",
    halfLifeHours: 60,
    maxAgeHours: 24 * 21,
    maxPerSource: 2,
    keywords:
      /(?<!\p{L})(venturada|cotos de monterrey|sierra norte|san agustín del? guadalix|guadalix|el molar|pedrezuela|el vellón|el espartal|cabanillas de la sierra|redueña|torrelaguna|navalafuente|bustarviejo|valdemanco|la cabrera|lozoyuela|sieteiglesias|garganta de los montes|buitrago de(l)? lozoya|valle del lozoya|a-1)(?!\p{L})/iu,
    exclude:
      /fotocasa|idealista|eleccion(es)?|\baemet\b|agencia estatal de meteorología|el tiempo en|marcador en directo|alineaciones|sofascore|actionnetwork|tarragona/i,
    topics: [
      { label: "Venturada", match: words("venturada|cotos de monterrey"), factor: 1.5 },
      {
        label: "servicios y sucesos",
        match: words(
          "incendio*|monte|temporal|nieve|nevada*|alerta|emergencia*|corte*|avería*|agua|luz|autobus*|bus|línea*|tráfico|carretera*|autovía|a-1|radar*|obras|accidente*|guardia civil|policía|detenid*|robo*|sanidad|centro de salud|médic*|colegio*|instituto|vivienda*|urbanísti*",
        ),
        factor: 1.6,
      },
      {
        label: "agenda",
        match: words(
          "cuentacuentos|cuento*|taller*|teatro|cine|concierto*|villancico*|belén|belenes|concurso*|sorteo|excursión|navidad|navidades|torneo|campamento*|papá noel|reyes|patinar|fiesta*|planes|feria|festival",
        ),
        factor: 0.7,
      },
      {
        label: "trámites",
        match: words("pleno|licitación|anuncio público|bases|bolsa de empleo|recaudación|adjudicación|concesión|explotación"),
        factor: 0.4,
      },
    ],
    sources: [
      { name: "Ayto. de Venturada", url: "https://venturada.org/feed/", weight: 1.4, official: true },
      ...townHalls([
        ["San Agustín del Guadalix", "https://sanagustindelguadalix.net/feed/"],
        ["El Molar", "https://elmolar.org/feed/"],
        ["Guadalix de la Sierra", "https://www.guadalixdelasierra.com/?format=feed&type=rss"],
        ["Cabanillas de la Sierra", "https://www.cabanillasdelasierra.es/tu-ayuntamiento/ultimas-noticias?format=feed&type=rss"],
        ["Redueña", "https://www.reduena.com/feed/"],
        ["Navalafuente", "https://www.navalafuente.org/feed/"],
        ["Bustarviejo", "https://www.ayuntamientodebustarviejo.org/feed/"],
        ["Valdemanco", "https://www.valdemanco.org/feed/"],
        ["La Cabrera", "https://www.lacabrera.es/feed/"],
        ["Lozoyuela", "https://www.lozoyuela.com/feed/"],
        ["Buitrago del Lozoya", "https://www.buitrago.org/inicio/actualidad-de-buitrago/?format=feed&type=rss"],
      ]),
      { name: "Senda Norte", url: "https://www.sendanorte.es/feed/" },
      { name: "Madrid Norte 24 horas", url: "https://www.madridnorte24horas.com/rss/", onlyKeywords: true },
      { name: "Crónica Norte", url: "https://www.cronicanorte.es/feed", onlyKeywords: true },
      { name: "Google News (Venturada)", url: googleNews("Venturada when:21d"), aggregator: true, onlyKeywords: true, excerpt: false },
      {
        name: "Google News (A-1)",
        url: googleNews(
          'Pedrezuela OR "El Vellón" OR Torrelaguna OR "San Agustín del Guadalix" OR "El Molar" OR "Guadalix de la Sierra" OR "Buitrago del Lozoya" when:10d',
        ),
        aggregator: true,
        onlyKeywords: true,
        excerpt: false,
        weight: 0.85,
      },
    ],
  },
  {
    id: "tarragona",
    title: "Tarragona",
    description: "La ciudad, el puerto y la costa donde está el barco",
    halfLifeHours: 24,
    maxAgeHours: 24 * 5,
    maxPerSource: 10,
    topics: [
      {
        label: "puerto y barco",
        match: words(
          "port de tarragona|puerto de tarragona|port tarraco|nàutic*|náutic*|serrallo|moll|muelle|amarre*|amarrador*|marina|veler*|autoritat portuària|autoridad portuaria|creuer*|crucero*",
        ),
        factor: 1.6,
      },
      { label: "meteorología", match: words("temporal|oleaje|onatge|viento|vent|lluvia*|pluja|pluges|alerta|borrasca"), factor: 1.4 },
    ],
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
    topics: [
      { label: "deporte", match: words("cf|fc|real sociedad|play off|liga|fútbol"), factor: 0.2 },
      { label: "opinión", match: words("opinión|editorial|columna|análisis"), factor: 0.6 },
    ],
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
    topics: [{ label: "famosos y virales", match: words("rihanna|viral|celebrity|singer|actor|actress|royal*"), factor: 0.4 }],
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
    maxPerSource: 4,
    topics: [
      { label: "directos y relleno", match: words("en directo|en vivo|en imágenes|comida de navidad|dónde ver|horario*|alineaciones"), factor: 0.4 },
    ],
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
    topics: [
      {
        label: "útil a bordo",
        match: words(
          "mediterráne*|tarragona|catalunya|cataluña|baleares|amarre*|fondeo*|boyas|salvamento|normativa|titulaciones|itb|seguridad|temporal|safety|weather|maintenance|anchor*|seamanship|how to",
        ),
        factor: 1.5,
      },
      { label: "regatas", match: words("regata*|race|championship*|mundial|ilca|preview|week|trofeo"), factor: 0.75 },
    ],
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
    topics: [
      { label: "compras", match: words("oferta*|chollo*|deal|deals|best|mejores|gift*|regalo*|discount*|percent off|sale"), factor: 0.3 },
      { label: "juegos", match: words("switch|playstation|xbox|vampire|juego*|videojuego*|game|games|gaming"), factor: 0.6 },
    ],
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
    topics: [
      {
        label: "tu stack",
        match: words(String.raw`typescript|javascript|node(?:\.js)?|next\.js|react|vite|docker|pnpm|npm|postgres*|css|vercel|claude code`),
        factor: 1.6,
      },
      {
        label: "desarrollo",
        match: words(
          "programming|language*|compiler*|database*|sql|rust|python|golang|java|api*|sdk|framework*|open source|git|github|gitlab|linux|kernel|debug*|code|coding|developer*|software|agent*|llm*|vulnerabilit*|cve",
        ),
        factor: 1.3,
      },
      { label: "eventos", match: words("qcon|podcast|webinar|presentation|keynote"), factor: 0.4 },
    ],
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
