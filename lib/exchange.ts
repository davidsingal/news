import { BlobNotFoundError, get, put } from "@vercel/blob";
import type { Candidate, Judgement } from "./judgement.ts";

/**
 * A store of its own, shared with the scheduled task of Claude. The task reads text written by others,
 * so its token must not reach the snapshot, and nothing found here is trusted.
 */
const token = () => process.env.EXCHANGE_BLOB_READ_WRITE_TOKEN;
export const hasExchange = () => Boolean(token());

interface Files {
  "candidates.json": { refreshedAt: number; candidates: Candidate[] };
  "judgement.json": { refreshedAt: number; judgement: Judgement };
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
