export type SectionId =
  | "venturada"
  | "tarragona"
  | "nacional"
  | "internacional"
  | "futbol"
  | "nautica"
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
  /** Town hall feed: its notices are never merged with those of another town. */
  official?: boolean;
  /** Set to false when the feed description is not a real summary. */
  excerpt?: boolean;
}

export interface Section {
  id: SectionId;
  title: string;
  description: string;
  /** Hours after which an item loses half of its score. */
  halfLifeHours: number;
  /** Items older than this are dropped. */
  maxAgeHours: number;
  /** Items matching this rank higher. */
  keywords?: RegExp;
  /** Items whose title matches this are dropped. */
  exclude?: RegExp;
  /** Items whose title matches this rank lower. */
  demote?: RegExp;
  /** Most items a single source can have in the section. */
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
  score: number;
  /** Other publishers covering the same story. */
  alsoIn: SourceLink[];
}
