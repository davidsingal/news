import type { Section, Source, Topic } from "./types.ts";

const googleNews = (query: string) =>
  `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=es&gl=ES&ceid=ES:es`;

/** Whole-word match that understands accents. `*` stands for any ending. */
const words = (list: string) =>
  new RegExp(String.raw`(?<!\p{L})(?:${list.replaceAll("*", String.raw`\p{L}*`)})(?!\p{L})`, "iu");

const townHalls = (towns: [name: string, url: string][]): Source[] =>
  towns.map(([name, url]) => ({ name: `Ayto. de ${name}`, url, official: true }));

const SEA_AND_WEATHER = words(
  "temporal|oleaje|onatge|olas|viento*|vent|ventades|lluvia*|pluja|pluges|borrasca*|alerta*|meteorológic*|meteorològic*|mestral|llevant|garbí|estado de la mar|estat de la mar|playa*|platja|platges",
);
const PORT = words(
  "port de tarragona|puerto de tarragona|port tarraco|port esportiu|puerto deportivo|nàutic*|náutic*|serrallo|moll|muelle|amarre*|amarrador*|amarratge*|marina|veler*|embarcacion*|embarcació|barco*|vaixell*|autoritat portuària|autoridad portuaria|creuer*|crucero*",
);
const FAMILY_PLANS = words(
  "qué hacer|què fer|planes|de ruta|agenda|fin de semana|cap de setmana|famili*|famíli*|niñ*|nens|infantil*|taller*|cuento*|conte|contes|espectacle*|espectáculo*|festival*|fira|feria|pessebre*|belén|belenes|cabalgata*|cavalcada*|pista de hielo|pista de gel|portaventura|museu*|museo*|amfiteatre|anfiteatro|castell*",
);

/** Plans for children from 1 to 8 years old. */
const SMALL_CHILDREN = words(
  "cuentacuentos|cuento*|conte|contes|contacontes|infantil*|niñ*|nens|nenes|bebé*|nadons|petits|ludoteca|títere*|titelles|circo|circ|magia|màgia|granja|papá noel|pare noel|reyes magos|reis mags|cabalgata*|cavalcada*|pista de hielo|pista de gel|patinar|portaventura|aquopolis|parque infantil|parc infantil|parc de nadal|belén viviente|pessebre vivent",
);
const OTHER_AGES = words("joven|jóvenes|jove|joves|juvenil*|mayores de|tercera edad|gent gran|jubila*");

/** Season's greetings and live blogs: nothing happened, or it is told better in its own item. */
const GREETINGS: Topic = {
  label: "felicitaciones",
  match: words("feliz navidad|felices fiestas|feliz año|bon nadal|bones festes|feliç any"),
  factor: 0.2,
};
const LIVE: Topic = { label: "directos", match: words("en directo|última hora|en vivo|live updates"), factor: 0.4 };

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
      { label: "niños pequeños", match: SMALL_CHILDREN, factor: 1.5 },
      { label: "otras edades", match: OTHER_AGES, factor: 0.6 },
      {
        label: "agenda",
        match: words(
          "taller*|teatro|cine|concierto*|villancico*|belenes|concurso*|sorteo|excursión|torneo|fiesta*|planes|feria|festival",
        ),
        factor: 0.7,
      },
      {
        label: "trámites",
        match: words("pleno|licitación|anuncio público|bases|bolsa de empleo|recaudación|adjudicación|concesión|explotación"),
        factor: 0.4,
      },
      GREETINGS,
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
    description: "Mar, puerto y planes en familia para los días de barco",
    halfLifeHours: 48,
    maxAgeHours: 24 * 7,
    maxPerSource: 5,
    keywords: new RegExp([SEA_AND_WEATHER, PORT, FAMILY_PLANS].map(({ source }) => source).join("|"), "iu"),
    exclude: /eleccion(es)?|eleccions|real zaragoza|sortir amb nens|barcelona con niños|en barcelona|a barcelona|nombre de niñ[oa]|marcador|alineaciones/i,
    topics: [
      // Published days ahead, so it has to outlive newer stories until the weekend.
      { label: "guía del fin de semana", match: /qué hacer en tarragona este fin de semana/i, factor: 4 },
      { label: "mar y tiempo", match: SEA_AND_WEATHER, factor: 2 },
      { label: "puerto y barco", match: PORT, factor: 1.7 },
      { label: "planes en familia", match: FAMILY_PLANS, factor: 1.6 },
      { label: "niños pequeños", match: SMALL_CHILDREN, factor: 2 },
      { label: "otras edades", match: OTHER_AGES, factor: 0.6 },
      {
        label: "moverse y servicios",
        match: words("ap-7|a-7|n-340|tren*|rodalies|autobús|autobuses|bus|aparcamiento*|parking|tráfico|trànsit|corte*|restaurante*|mercado*|mercat*"),
        factor: 1.3,
      },
      {
        label: "política y empresa",
        match: words(
          "pleno|ple|presupuesto*|pressupost*|oposición|oposició|psc|erc|pp|vox|junts|alcalde*|alcaldessa|concejal*|regidor*|logístic*|logistics|empresarial*|hub|hubs|inversión|inversions|ferroviari*|contenidor*|contenedor*|drons|desnonament*|desahucio*|judici*|juicio*",
        ),
        factor: 0.5,
      },
      GREETINGS,
    ],
    sources: [
      { name: "Diari de Tarragona", url: "https://www.diaridetarragona.com/rss/tarragona" },
      { name: "Diari de Tarragona", url: "https://www.diaridetarragona.com/rss/ocio", weight: 1.2 },
      { name: "Diari de Tarragona", url: "https://www.diaridetarragona.com/rss/costa", onlyKeywords: true },
      { name: "Tarragona Digital", url: "https://tarragonadigital.com/rss", lang: "ca" },
      { name: "Port de Tarragona", url: "https://www.porttarragona.cat/ca/noticies?format=feed&type=rss", lang: "ca", official: true, weight: 1.3 },
      { name: "Ajuntament de Salou", url: "https://www.salou.cat/RSS", lang: "ca", official: true, onlyKeywords: true, weight: 0.8 },
      { name: "Ajuntament de Cambrils", url: "https://www.cambrils.cat/RSS", lang: "ca", official: true, onlyKeywords: true, weight: 0.8 },
      {
        name: "Google News (mar y tiempo)",
        url: googleNews("Tarragona (temporal OR oleaje OR viento OR lluvia OR playa OR amarres) when:4d"),
        aggregator: true,
        onlyKeywords: true,
        excerpt: false,
        weight: 0.85,
      },
      {
        name: "Google News (planes)",
        url: googleNews('Tarragona ("en familia" OR niños OR planes OR "fin de semana" OR PortAventura) when:6d'),
        aggregator: true,
        onlyKeywords: true,
        excerpt: false,
        weight: 0.85,
      },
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
      LIVE,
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
    topics: [
      { label: "famosos y virales", match: words("rihanna|viral|celebrity|singer|actor|actress|royal*"), factor: 0.4 },
      LIVE,
    ],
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
    description: "Seguridad, puertos, mantenimiento y vida a bordo",
    halfLifeHours: 60,
    maxAgeHours: 24 * 14,
    exclude: /felices fiestas|feliz navidad|cookie policy|privacy policy/i,
    topics: [
      {
        label: "seguridad y avisos",
        match: words(
          "temporal|aviso rojo|aviso naranja|aviso amarillo|olas|oleaje|salvamento|rescat*|rescue*|seguridad|safety|naufrag*|hundi*|vía de agua|calado|dragado|orca*|línea de vida|gale|storm|weather",
        ),
        factor: 1.6,
      },
      {
        label: "normativa y amarres",
        match: words(
          "normativa|real decreto|titulación|titulaciones|itb|matriculación|seguro|bandera|baliza*|amarre*|fondeo*|boyas|puerto deportivo|puertos deportivos|marina|marinas|posidonia",
        ),
        factor: 1.5,
      },
      {
        label: "mantenimiento y maniobra",
        match: words(
          "mantenimiento|repar*|motor fueraborda|antifouling|osmosis|batería*|fabricar|maniobra*|bricolaje|cómo|how to|replacing|repair*|fix|maintenance|anchor|anchoring|anchorage|engine|diy|refit",
        ),
        factor: 1.4,
      },
      {
        label: "Mediterráneo",
        match: words("mediterráne*|mediterranean|tarragona|catalunya|cataluña|baleares|balears|mallorca|menorca|ibiza|formentera|costa daurada|costa brava"),
        factor: 1.4,
      },
      {
        label: "velero pequeño",
        match: words(
          "velero*|jarcia*|aparejo|génova|foque|spinnaker|mástil|orza|timón|trimar|fueraborda|eslora|sailboat*|small boat*|pocket cruiser*|rigging|mast|keel|rudder|sails|sail trim|outboard*|bowsprit|dinghy",
        ),
        factor: 1.4,
      },
      {
        label: "motor y grandes yates",
        match: words("superyacht*|superyate*|megayate*|yates de lujo|motor yacht*|motorboat*|lancha*|moto de agua|motos de agua|powerboat*"),
        factor: 0.4,
      },
      { label: "crucero en familia", match: words("en familia|familiar*|niños|family|families|kids|children|travesía"), factor: 1.4 },
      {
        label: "regatas",
        match: words(
          "regata*|race|races|racing|racer|championship*|campeon*|mundial|europeo|ilca*|j/70|snipe|optimist|trofeo|copa|cup|series|sorteo|preview|federación|the ocean race|golden globe",
        ),
        factor: 0.5,
      },
      { label: "sector", match: words("metstrade|empresas|astillero*|facturación|presidir*|presidente|boat of the year|biggest"), factor: 0.6 },
    ],
    sources: [
      { name: "Gaceta Náutica", url: "https://www.gacetanautica.es/rss", weight: 1.1 },
      { name: "Navegar", url: "https://www.navegar.net/feed/", weight: 1.1 },
      { name: "Panorama Náutico", url: "https://www.panoramanautico.com/feed", weight: 1.1 },
      { name: "Náutica Digital", url: "https://www.nauticadigital.com/feed/" },
      { name: "Navegantes Oceánicos", url: "https://navegantesoceanicos.com/feed/", weight: 1.1 },
      { name: "ANEN", url: "https://www.anen.es/feed/", weight: 0.9 },
      { name: "Practical Boat Owner", url: "https://www.pbo.co.uk/feed", lang: "en" },
      { name: "Yachting Monthly", url: "https://www.yachtingmonthly.com/feed", lang: "en", weight: 0.9 },
      { name: "Yachting World", url: "https://www.yachtingworld.com/feed", lang: "en", weight: 0.9 },
      { name: "Sail-World", url: "https://www.sail-world.com/rss/", lang: "en", weight: 0.5 },
    ],
  },
  {
    id: "ciencia",
    title: "Ciencia",
    description: "Espacio, salud, naturaleza e investigación",
    halfLifeHours: 48,
    maxAgeHours: 24 * 7,
    topics: [
      { label: "opinión", match: words("opinión|editorial|columna|podcast"), factor: 0.6 },
      { label: "curiosidades", match: words("curiosidades|mejores fotos|mejores imágenes|selección anual|guinness|quiz"), factor: 0.4 },
    ],
    sources: [
      { name: "El País", url: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/ciencia/portada" },
      { name: "El Mundo", url: "https://e00-elmundo.uecdn.es/elmundo/rss/ciencia.xml" },
      { name: "ABC", url: "https://www.abc.es/rss/2.0/ciencia/" },
      { name: "La Vanguardia", url: "https://www.lavanguardia.com/rss/ciencia.xml" },
      { name: "elDiario.es", url: "https://www.eldiario.es/rss/ciencia/" },
      { name: "Agencia SINC", url: "https://www.agenciasinc.es/feed/Noticias", weight: 1.1 },
      { name: "The Conversation", url: "https://theconversation.com/es/ciencia/articles.atom", weight: 0.8 },
      { name: "Ars Technica", url: "https://feeds.arstechnica.com/arstechnica/science", lang: "en", weight: 0.9 },
      { name: "Quanta Magazine", url: "https://www.quantamagazine.org/feed/", lang: "en" },
    ],
  },
  {
    id: "tecnologia",
    title: "Tecnología",
    description: "Producto e industria",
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
      { name: "Hacker News", url: "https://news.ycombinator.com/", lang: "en", hackerNews: true },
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
