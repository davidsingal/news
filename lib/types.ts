export type SectionId =
  | "venturada"
  | "tarragona"
  | "nacional"
  | "internacional"
  | "futbol"
  | "nautica"
  | "ciencia"
  | "tecnologia"
  | "programacion";

export type Lang = "es" | "ca" | "en";

export interface Source {
  /** Publisher name shown next to every headline. */
  name: string;
  url: string;
  lang?: Lang;
  /** Editorial weight, 1 = neutral. */
  weight?: number;
  /** Keep only items that mention one of the section keywords. */
  onlyKeywords?: boolean;
  /** Google News search feed: the real publisher comes in <source>. */
  aggregator?: boolean;
  /** Read through the official Hacker News API instead of a feed. */
  hackerNews?: boolean;
  /** Town hall feed: its notices are never merged with those of another town. */
  official?: boolean;
  /** Set to false when the feed description is not a real summary. */
  excerpt?: boolean;
}

/** Raises (factor > 1) or lowers (factor < 1) the items whose title matches. */
export interface Topic {
  label: string;
  match: RegExp;
  factor: number;
}

export interface Section {
  id: SectionId;
  title: string;
  description: string;
  /** Hours after which an item loses half of its score. */
  halfLifeHours: number;
  /** Items older than this are dropped. */
  maxAgeHours: number;
  /** Used by sources with `onlyKeywords`. */
  keywords?: RegExp;
  /** Items whose title matches this are dropped. */
  exclude?: RegExp;
  topics?: Topic[];
  /** Items a single source can have before the next ones start to lose score. */
  maxPerSource?: number;
  sources: Source[];
}

export interface RawItem {
  title: string;
  url: string;
  publishedAt: number;
  excerpt?: string;
  image?: string;
  publisher?: string;
}

export interface SourceLink {
  name: string;
  url: string;
  /** As the publisher wrote them. */
  title: string;
  excerpt?: string;
  lang: Lang;
  viaGoogleNews: boolean;
}

export interface Article {
  title: string;
  url: string;
  source: string;
  viaGoogleNews: boolean;
  official: boolean;
  lang: Lang;
  section: SectionId;
  publishedAt: number;
  excerpt?: string;
  image?: string;
  /** The photo is heavy: serve a smaller copy. */
  resizeImage?: boolean;
  score: number;
  /** Labels of the topics that changed the score. */
  topics: string[];
  /** Shared by the items that tell the same story, when it has been judged. */
  story?: string;
  /** In Spanish, written by Claude. The title and the excerpt above stay as published. */
  text?: { title: string; excerpt?: string };
  /** Other publishers covering the same story. */
  alsoIn: SourceLink[];
}
