import { describe, expect, it } from "vitest";
import { parseFeed, plainText, safeUrl, truncate } from "../lib/parse.ts";

const FEED = "https://example.com/feed";
const rss = (item: string) => `<rss><channel><title>Feed</title><item>${item}</item></channel></rss>`;
const DATE = "<pubDate>Thu, 17 Dec 2026 10:00:00 GMT</pubDate>";

describe("parseFeed", () => {
  it("reads RSS with CDATA, escaped markup and entities", () => {
    const [item] = parseFeed(
      rss(`<title><![CDATA[L&#39;Ajuntament]]></title><link>https://example.com/a?x=1&amp;y=2</link>
        <description>La de &lt;b&gt;Granada&lt;/b&gt;, &amp;quot;era&amp;quot;</description>${DATE}`),
      FEED,
    );
    expect(item).toMatchObject({
      title: "L'Ajuntament",
      url: "https://example.com/a?x=1&y=2",
      excerpt: 'La de Granada, "era"',
      publishedAt: Date.UTC(2026, 11, 17, 10),
    });
  });

  it("reads Atom and prefers the alternate link", () => {
    const [item] = parseFeed(
      `<feed><entry><title type="html">Hi</title><link rel="self" href="https://example.com/self"/>
        <link rel="alternate" href="/post"/><updated>2026-12-17T10:00:00Z</updated></entry></feed>`,
      FEED,
    );
    expect(item?.url).toBe("https://example.com/post");
  });

  it("skips videos when choosing the image", () => {
    const [item] = parseFeed(
      rss(`<title>T</title><link>https://example.com/a</link>${DATE}
        <media:content url="https://example.com/v.mp4" type="video/mp4"/>
        <media:content url="http://example.com/i.jpg" type="image/jpeg"/>`),
      FEED,
    );
    expect(item?.image).toBe("https://example.com/i.jpg");
  });

  it("falls back to the first image in the content", () => {
    const [item] = parseFeed(
      rss(`<title>T</title><link>https://example.com/a</link>${DATE}
        <description><![CDATA[<p><img alt="" src="https://example.com/i.png">Text</p>]]></description>`),
      FEED,
    );
    expect(item?.image).toBe("https://example.com/i.png");
  });

  it("ignores tracking pixels and asks the BBC for larger images", () => {
    const [pixel] = parseFeed(
      rss(`<title>T</title><link>https://example.com/a</link>${DATE}
        <description><![CDATA[<img src="https://secure-uk.imrworldwide.com/cgi-bin/m?x=1"/>Text]]></description>`),
      FEED,
    );
    expect(pixel?.image).toBeUndefined();
    const [bbc] = parseFeed(
      rss(`<title>T</title><link>https://example.com/a</link>${DATE}
        <media:thumbnail url="https://ichef.bbci.co.uk/ace/ws/240/a.jpg"/>`),
      FEED,
    );
    expect(bbc?.image).toBe("https://ichef.bbci.co.uk/ace/ws/800/a.jpg");
  });

  it("skips emoji and the picture of a missing photo", () => {
    const [emoji] = parseFeed(
      rss(`<title>T</title><link>https://example.com/a</link>${DATE}
        <description><![CDATA[<img src="https://s.w.org/images/core/emoji/17/72x72/1f384.png"><img src="/i.jpg">]]></description>`),
      FEED,
    );
    expect(emoji?.image).toBe("https://example.com/i.jpg");
    const [missing] = parseFeed(
      rss(`<title>T</title><link>https://example.com/a</link>${DATE}
        <media:content url="https://example.com/images/404.jpg" type="image/jpeg"/>`),
      FEED,
    );
    expect(missing?.image).toBeUndefined();
  });

  it("removes the WordPress footer from the excerpt", () => {
    const [item] = parseFeed(
      rss(`<title>T</title><link>https://example.com/a</link>${DATE}
        <description>Horario nuevo. La entrada T se publicó primero en Ayuntamiento.</description>`),
      FEED,
    );
    expect(item?.excerpt).toBe("Horario nuevo.");
  });

  it("drops items without a date or with an unsafe link", () => {
    expect(parseFeed(rss("<title>T</title><link>https://example.com/a</link>"), FEED)).toEqual([]);
    expect(parseFeed(rss(`<title>T</title><link>javascript:alert(1)</link>${DATE}`), FEED)).toEqual([]);
  });

  it("rejects HTML pages served instead of a feed", () => {
    expect(() => parseFeed("<html><body>Not found</body></html>", FEED)).toThrow();
  });
});

it("strips tags and scripts", () => {
  expect(plainText("<p>Hola</p><p>mundo</p><script>x()</script>")).toBe("Hola mundo");
});

it("keeps comparison signs that are not tags", () => {
  expect(plainText("a &lt; b")).toBe("a < b");
});

it("truncates on a word boundary", () => {
  expect(truncate("uno dos tres cuatro", 13)).toBe("uno dos tres…");
});

it("accepts only http(s)", () => {
  expect(safeUrl("data:text/html,x")).toBeUndefined();
});
