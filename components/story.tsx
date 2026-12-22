import { getImageProps } from "next/image";
import { formatDateTime } from "../lib/format.ts";
import { getSection } from "../lib/sections.ts";
import type { Article, Lang } from "../lib/types.ts";
import { NewsImage } from "./news-image.tsx";
import { RelativeTime } from "./relative-time.tsx";

const LANGUAGES: Record<Exclude<Lang, "es">, string> = { ca: "en catalán", en: "en inglés" };

/** Width of the picture of each variant, for the browser to choose a copy. The breakpoints are those of globals.css. */
const PICTURE_SIZES = {
  lead: "(max-width: 64rem) 94vw, 46rem",
  feature: "(max-width: 44rem) 94vw, 47rem",
  card: "(max-width: 44rem) 34vw, (max-width: 64rem) 47vw, 26rem",
  item: "(max-width: 44rem) 34vw, 13rem",
};
/** The first card of a block keeps its full width on a phone. */
const OPENING_CARD_SIZES = "(max-width: 44rem) 94vw, (max-width: 64rem) 47vw, 26rem";

interface Props {
  article: Article;
  /** Every variant but "row" has a picture, or the name of the section in its place. */
  variant: "lead" | "card" | "feature" | "item" | "row";
  /** Level of the headline in the outline of the page. */
  heading: "h2" | "h3";
  /** The card opens its block. */
  opening?: boolean;
  showSection?: boolean;
}

function smallerCopies(src: string, sizes: string) {
  const { srcSet } = getImageProps({ src, sizes, alt: "", fill: true }).props;
  return { srcSet, sizes };
}

export function Story({ article, variant, heading: Heading, opening, showSection }: Props) {
  const { title, url, source, viaGoogleNews, lang, section, publishedAt, excerpt, image, resizeImage, alsoIn } = article;
  const sectionTitle = getSection(section)?.title;
  return (
    <article className={`story ${variant}`}>
      {variant !== "row" && (
        <div className="picture">
          <span aria-hidden="true">{sectionTitle}</span>
          {image && (
            <NewsImage
              src={image}
              eager={variant === "lead"}
              {...(resizeImage && smallerCopies(image, opening ? OPENING_CARD_SIZES : PICTURE_SIZES[variant]))}
            />
          )}
        </div>
      )}
      <div className="body">
        {showSection && (
          <p className="section-label">{sectionTitle}</p>
        )}
        <Heading lang={lang}>
          <a href={url} target="_blank" rel="noopener noreferrer" aria-describedby="new-tab">
            {title}
          </a>
        </Heading>
        {excerpt && (
          <p className="excerpt" lang={lang}>
            {excerpt}
          </p>
        )}
        <p className="meta">
          <span className="source">{source}</span>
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
                <a href={other.url} target="_blank" rel="noopener noreferrer" aria-describedby="new-tab">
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
