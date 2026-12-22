import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageFooter } from "../../../components/page-footer.tsx";
import { SeaForecast } from "../../../components/sea-forecast.tsx";
import { SignalFlag } from "../../../components/signal-flag.tsx";
import { Story } from "../../../components/story.tsx";
import { WeatherAlerts } from "../../../components/weather-alerts.tsx";
import { assertNotEmpty, getSectionNews } from "../../../lib/news.ts";
import { MAX_SECTION_STORIES } from "../../../lib/rank.ts";
import { getSection, SECTIONS } from "../../../lib/sections.ts";

// Keep in sync with FEED_REVALIDATE_SECONDS: Next.js needs a literal here.
export const revalidate = 900;
export const dynamicParams = false;

interface Props {
  params: Promise<{ slug: string }>;
}

export const generateStaticParams = () => SECTIONS.map(({ id }) => ({ slug: id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const section = getSection((await params).slug);
  return { title: section?.title, description: section?.description };
}

export default async function SectionPage({ params }: Props) {
  const section = getSection((await params).slug);
  if (!section) notFound();
  const { articles, failedSources, savedSources } = await getSectionNews(section);
  assertNotEmpty(articles.length);
  return (
    <>
      <header className="section-header">
        <h1>
          <SignalFlag section={section.id} />
          {section.title}
        </h1>
        <p>{section.description}</p>
      </header>
      {(section.id === "venturada" || section.id === "tarragona") && <WeatherAlerts only={section.id} />}
      {section.id === "tarragona" && <SeaForecast />}
      {articles.length === 0 && <p className="empty">Ahora mismo no hay noticias. Vuelve en unos minutos.</p>}
      <ol className="highlights">
        {articles.slice(0, MAX_SECTION_STORIES).map((article, index) => (
          <li key={article.url}>
            <Story article={article} variant={index === 0 ? "lead" : "card"} />
          </li>
        ))}
      </ol>
      <PageFooter failedSources={failedSources} savedSources={savedSources} />
    </>
  );
}
