import { decodeHTML } from "entities";
import { XMLParser } from "fast-xml-parser";
import type { RawItem } from "./types.ts";

const MAX_ITEMS = 60;
const EXCERPT_LENGTH = 220;

// Entities are decoded below: the parser caps expansions and large feeds exceed the cap.
const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@",
  processEntities: false,
  parseTagValue: false,
  parseAttributeValue: false,
});

const TRACKERS = /imrworldwide|doubleclick|feedburner|scorecardresearch|\/pixel\b/i;
/** Emoji that WordPress inserts as images, and the "not found" picture of some publishers. */
const NOT_A_PHOTO = /\/\/s\.w\.org\/|\/(404|default)\.(jpe?g|png|webp|gif)\b/i;
/** Footer that WordPress appends to every feed summary. */
const WORDPRESS_FOOTER = /\s*(La entrada .+ se publicó primero en|The post .+ (appeared )?first (appeared )?on) .+$/;

type Node = Record<string, unknown>;

const list = (value: unknown): unknown[] =>
  value === undefined || value === null ? [] : Array.isArray(value) ? value : [value];

const isNode = (value: unknown): value is Node => typeof value === "object" && value !== null;

function text(value: unknown): string {
  const first = list(value)[0];
  if (typeof first === "string") return first.trim();
  return isNode(first) ? text(first["#text"]) : "";
}

const attr = (node: unknown, name: string) => (isNode(node) ? text(node[`@${name}`]) : "");

/** Markup may be escaped once or twice, so decode before and after dropping tags. */
export function plainText(html: string): string {
  const withoutTags = decodeHTML(html)
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/?[a-z][^>]*>|<!--[\s\S]*?-->/gi, (tag) => (/^<\/?(b|i|em|strong|a|span)\b/i.test(tag) ? "" : " "));
  return decodeHTML(withoutTags).replace(/\s+/g, " ").trim();
}

export function truncate(value: string, max = EXCERPT_LENGTH): string {
  if (value.length <= max) return value;
  const cut = value.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max / 2)).replace(/[\s,.;:]+$/, "")}…`;
}

/** Only http(s) URLs may reach an href or src. */
export function safeUrl(value: string, base?: string): string | undefined {
  try {
    const url = new URL(decodeHTML(value.trim()), base);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}

function link(item: Node, base: string): string | undefined {
  const links = list(item.link);
  const atom =
    links.find((l) => isNode(l) && ["", "alternate"].includes(attr(l, "rel")) && attr(l, "href")) ?? undefined;
  const raw = atom ? attr(atom, "href") : text(links.find((l) => text(l))) || text(item.guid);
  return raw ? safeUrl(raw, base) : undefined;
}

function image(item: Node, base: string): string | undefined {
  const groups = list(item["media:group"]).filter(isNode);
  const media = [item, ...groups].flatMap((n) => [...list(n["media:content"]), ...list(n["media:thumbnail"])]);
  const candidates = [...media, ...list(item.enclosure)].filter((node) => {
    const kind = `${attr(node, "type")} ${attr(node, "medium")}`;
    return !/video|audio/.test(kind) && !/\.(mp4|mp3|m3u8)(\?|$)/i.test(attr(node, "url"));
  });
  let raw = candidates.map((node) => attr(node, "url")).find((src) => src && !NOT_A_PHOTO.test(src));
  if (!raw) {
    const html = text(item["content:encoded"]) || text(item.content) || text(item.description);
    const markup = html.includes("<img") ? html : decodeHTML(html);
    raw = [...markup.matchAll(/<img\b[^>]*?\ssrc=["']([^"']+)["']/gi)]
      .map((match) => match[1]!)
      .find((src) => !TRACKERS.test(src) && !NOT_A_PHOTO.test(src));
  }
  const url = raw ? safeUrl(raw, base) : undefined;
  return (
    url
      ?.replace(/^http:/, "https:")
      // BBC feeds link 240px thumbnails, the same path serves larger widths.
      .replace(/^(https:\/\/ichef\.bbci\.co\.uk\/ace\/\w+)\/240\//, "$1/800/")
  );
}

/** Parses RSS 2.0, RSS 1.0 (RDF) and Atom into a common shape. */
export function parseFeed(xml: string, feedUrl: string): RawItem[] {
  const doc = parser.parse(xml) as Node;
  const rss = isNode(doc.rss) ? doc.rss.channel : undefined;
  const nodes = isNode(rss)
    ? list(rss.item)
    : isNode(doc.feed)
      ? list(doc.feed.entry)
      : isNode(doc["rdf:RDF"])
        ? list(doc["rdf:RDF"].item)
        : undefined;
  if (!nodes) throw new Error("Not an RSS or Atom feed");

  return nodes
    .slice(0, MAX_ITEMS)
    .filter(isNode)
    .flatMap((item) => {
      const title = plainText(text(item.title));
      const url = link(item, feedUrl);
      const publishedAt = Date.parse(
        text(item.pubDate) || text(item.published) || text(item["dc:date"]) || text(item.updated),
      );
      if (!title || !url || Number.isNaN(publishedAt)) return [];
      const excerpt = plainText(text(item.description) || text(item.summary)).replace(WORDPRESS_FOOTER, "");
      return [
        {
          title,
          url,
          publishedAt,
          excerpt: excerpt && excerpt !== title ? truncate(excerpt) : undefined,
          image: image(item, feedUrl),
          publisher: plainText(text(item.source)) || undefined,
        },
      ];
    });
}
