/** Photos heavier than this are resized by Vercel, which has a monthly quota. The rest load from the publisher. */
export const LARGE_IMAGE_BYTES = 200 * 1024;
/** Lower for the photo that opens a page, because it decides how fast the page feels. */
export const LARGE_LEAD_IMAGE_BYTES = 100 * 1024;

/**
 * Servers whose photos may be resized. An open list would let anyone spend the quota.
 * A large photo from another server loads as it is, and the refresh logs its host.
 */
export const IMAGE_HOSTS = [
  "cdn.arstechnica.net",
  "devblogs.microsoft.com",
  "e00-elmundo.uecdn.es",
  "i.blogs.es",
  "ichef.bbci.co.uk",
  "imagenes.diaridetarragona.com",
  "imagenes.elpais.com",
  "imagenes2.mundodeportivo.com",
  "images.theconversation.com",
  "img.asmedia.epimg.net",
  "keyassets.timeincuk.net",
  "platform.theverge.com",
  "res.infoq.com",
  "s1.abcstatics.com",
  "static.eldiario.es",
  "tarragonadigital.com",
  "venturada.org",
  "www.buitrago.org",
  "www.lavanguardia.com",
  "www.lozoyuela.com",
  "www.madridnorte24horas.com",
  "www.nauticadigital.com",
  "www.porttarragona.cat",
  "www.sendanorte.es",
];

/** By image URL. `null` when the server does not tell the size. */
export type ImageSizes = Record<string, number | null>;

const TIMEOUT_MS = 10_000;

/** Asks for the headers only, so nothing is downloaded. */
async function fetchImageSize(url: string): Promise<number | null> {
  const response = await fetch(url, {
    method: "HEAD",
    cache: "no-store",
    headers: { "User-Agent": "Mozilla/5.0 (compatible; PersonalNewsReader/1.0)" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return Number(response.headers.get("content-length")) || null;
}

/** Known photos are not asked for again. Those that fail are left out, to be tried in the next refresh. */
export async function measureImages(
  urls: string[],
  previous: ImageSizes = {},
  measure: (url: string) => Promise<number | null> = fetchImageSize,
): Promise<ImageSizes> {
  const sizes = await Promise.all(
    [...new Set(urls)].map(async (url): Promise<[string, number | null][]> => {
      const known = previous[url];
      if (known !== undefined) return [[url, known]];
      try {
        return [[url, await measure(url)]];
      } catch {
        return [];
      }
    }),
  );
  return Object.fromEntries(sizes.flat());
}

const isLarge = (size: number | null | undefined, limit = LARGE_IMAGE_BYTES) =>
  size === null || (size !== undefined && size > limit);

/** An unknown size counts as large, just in case. A photo that was never measured does not. */
export function shouldResize(url: string, sizes: ImageSizes = {}, { lead = false } = {}): boolean {
  return isLarge(sizes[url], lead ? LARGE_LEAD_IMAGE_BYTES : LARGE_IMAGE_BYTES) && IMAGE_HOSTS.includes(new URL(url).host);
}

/** Hosts to consider for `IMAGE_HOSTS`. */
export function unlistedHosts(sizes: ImageSizes): string[] {
  const large = Object.keys(sizes).filter((url) => isLarge(sizes[url]));
  return [...new Set(large.map((url) => new URL(url).host))].filter((host) => !IMAGE_HOSTS.includes(host));
}
