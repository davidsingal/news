import Link from "next/link";
import { PageFooter } from "../components/page-footer.tsx";
import { WeekendForecast } from "../components/sea-forecast.tsx";
import { Story } from "../components/story.tsx";
import { WeatherAlerts } from "../components/weather-alerts.tsx";
import { getFrontPage } from "../lib/news.ts";
import type { Article } from "../lib/types.ts";

// Safety net: the scheduled refresh already renews every page. The sea forecast shortens it to one hour.
export const revalidate = 21600;

const STORIES_PER_SECTION = 4;

function Columns({ articles }: { articles: Article[] }) {
  return (
    <ul className="columns ruled">
      {articles.slice(0, STORIES_PER_SECTION).map((article, index) => (
        <li key={article.url}>
          <Story article={article} variant="card" heading="h3" opening={index === 0} />
        </li>
      ))}
    </ul>
  );
}

/** The best story with a photo opens the block; the others keep their order. */
function Feature({ articles }: { articles: Article[] }) {
  const shown = articles.slice(0, STORIES_PER_SECTION);
  const feature = shown.find(({ image }) => image) ?? shown[0];
  if (!feature) return null;
  return (
    <div className="split ruled">
      <Story article={feature} variant="feature" heading="h3" />
      <ul>
        {shown
          .filter((article) => article !== feature)
          .map((article) => (
            <li key={article.url}>
              <Story article={article} variant="row" heading="h3" />
            </li>
          ))}
      </ul>
    </div>
  );
}

export default async function FrontPage() {
  const { highlights, sections, failedSources, savedSources, refreshedAt } = await getFrontPage();
  return (
    <>
      <h1 className="visually-hidden">Noticias destacadas</h1>
      <div className="briefing">
        <WeatherAlerts />
        <WeekendForecast />
      </div>
      {highlights.length === 0 && <p className="empty">Ahora mismo no hay noticias. Vuelve en unos minutos.</p>}
      <ol className="front ruled">
        {highlights.map((article, index) => (
          <li key={article.url}>
            <Story article={article} variant={index === 0 ? "lead" : "card"} heading="h2" showSection />
          </li>
        ))}
      </ol>
      <div className="sections">
        {sections
          .filter(({ articles }) => articles.length > 0)
          .map(({ section, articles }, index) => (
            <section key={section.id} aria-labelledby={section.id}>
              <header>
                <h2 id={section.id}>
                  <Link href={`/seccion/${section.id}`}>{section.title}</Link>
                </h2>
                <Link href={`/seccion/${section.id}`} className="see-all">
                  Ver todo<span className="visually-hidden"> en {section.title}</span>
                </Link>
              </header>
              {/* Two layouts take turns, so that eight sections in a row do not look the same. */}
              {index % 2 === 0 ? <Columns articles={articles} /> : <Feature articles={articles} />}
            </section>
          ))}
      </div>
      <PageFooter failedSources={failedSources} savedSources={savedSources} refreshedAt={refreshedAt} />
    </>
  );
}
