import { formatDateTime } from "../lib/format.ts";
import { getSection } from "../lib/sections.ts";
import type { Article, Lang } from "../lib/types.ts";
import { NewsImage } from "./news-image.tsx";
import { RelativeTime } from "./relative-time.tsx";
import { SignalFlag } from "./signal-flag.tsx";

const LANGUAGES: Record<Exclude<Lang, "es">, string> = { ca: "en catalán", en: "en inglés" };

interface Props {
  article: Article;
  /** Every variant but "row" has a picture, or the flag of the section in its place. */
  variant: "lead" | "card" | "feature" | "item" | "row";
  showSection?: boolean;
}

export function Story({ article, variant, showSection }: Props) {
  const { title, url, source, viaGoogleNews, lang, section, publishedAt, excerpt, image, alsoIn } = article;
  const Heading = showSection ? "h2" : "h3";
  return (
    <article className={`story ${variant}`}>
      {variant !== "row" && (
        <div className="picture">
          <SignalFlag section={section} />
          {image && <NewsImage src={image} eager={variant === "lead"} />}
        </div>
      )}
      <div className="body">
        {showSection && (
          <p className="section-label">
            <SignalFlag section={section} />
            {getSection(section)?.title}
          </p>
        )}
        <Heading lang={lang}>
          <a href={url} target="_blank" rel="noopener noreferrer">
            {title}
          </a>
        </Heading>
        {excerpt && (
          <p className="excerpt" lang={lang}>
            {excerpt}
          </p>
        )}
        <p className="meta">
          <a href={url} target="_blank" rel="noopener noreferrer" className="source">
            {source}
          </a>
          {viaGoogleNews && <span>vía Google News</span>}
          {lang !== "es" && <span>{LANGUAGES[lang]}</span>}
          <RelativeTime timestamp={publishedAt} absolute={formatDateTime(publishedAt)} />
        </p>
        {alsoIn.length > 0 && (
          <p className="also">
            También en{" "}
            {alsoIn.map((other, index) => (
              <span key={other.url}>
                {index > 0 && ", "}
                <a href={other.url} target="_blank" rel="noopener noreferrer">
                  {other.name}
                </a>
              </span>
            ))}
          </p>
        )}
      </div>
    </article>
  );
}
