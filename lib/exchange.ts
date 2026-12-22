import { BlobNotFoundError, get, put } from "@vercel/blob";
import type { Judgement } from "./judgement.ts";
import type { Snapshot } from "./snapshot.ts";
import type { StoryText } from "./texts.ts";

/**
 * A store of its own, shared with the scheduled task of Claude. The task reads text written by others,
 * so its token must not reach the snapshot, and nothing found here is trusted.
 */
const token = () => process.env.EXCHANGE_BLOB_READ_WRITE_TOKEN;
export const hasExchange = () => Boolean(token());

interface Files {
  /** A copy of the snapshot, for the task to rank the news exactly as the pages do. */
  "news.json": Snapshot;
  /** The texts arrive in a second upload, so that running out of time does not lose the judgement. */
  "answer.json": { refreshedAt: number; judgement: Judgement; texts?: StoryText[] };
}

export async function readExchange<Name extends keyof Files>(name: Name): Promise<Files[Name] | undefined> {
  try {
    const blob = await get(name, { access: "private", useCache: false, token: token() });
    return blob?.stream ? ((await new Response(blob.stream).json()) as Files[Name]) : undefined;
  } catch (error) {
    if (error instanceof BlobNotFoundError) return undefined;
    throw error;
  }
}

export async function writeExchange<Name extends keyof Files>(name: Name, content: Files[Name]): Promise<void> {
  await put(name, JSON.stringify(content), {
    access: "private",
    allowOverwrite: true,
    contentType: "application/json",
    token: token(),
  });
}
