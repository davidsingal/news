// Steps of the scheduled task of Claude, see automation/judge-stories.md:
//   pnpm stories pull    downloads the items and writes the list to read
//   pnpm stories check   validates the answer
//   pnpm stories push    validates and uploads the answer
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { readExchange, writeExchange } from "../lib/exchange.ts";
import { type Candidate, listCandidates, readAnswer } from "../lib/judgement.ts";

const DIR = process.env.STORIES_DIR || ".stories";
const CANDIDATES = `${DIR}/candidates.json`;
const LIST = `${DIR}/items.txt`;
const ANSWER = `${DIR}/answer.json`;

const readJson = (path: string): unknown => JSON.parse(readFileSync(path, "utf8"));

async function pull() {
  const file = await readExchange("candidates.json");
  if (!file) throw new Error("There are no items to judge");
  mkdirSync(DIR, { recursive: true });
  writeFileSync(CANDIDATES, JSON.stringify(file));
  writeFileSync(LIST, `${listCandidates(file.candidates).trim()}\n`);
  writeFileSync(ANSWER, "{}\n");
  console.log(`${file.candidates.length} items in ${LIST}. Write the answer to ${ANSWER}`);
}

function check() {
  const { refreshedAt, candidates } = readJson(CANDIDATES) as { refreshedAt: number; candidates: Candidate[] };
  const { judgement, problems } = readAnswer(readJson(ANSWER), candidates);
  for (const problem of problems) console.error(problem);
  if (problems.length > 0) throw new Error(`Fix ${problems.length} problems in ${ANSWER}`);
  console.log(`Valid: ${judgement.groups.length} groups`);
  return { refreshedAt, judgement };
}

const steps: Record<string, () => unknown> = { pull, check, push: async () => writeExchange("judgement.json", check()) };
const step = steps[process.argv[2] ?? ""];
if (!step) throw new Error("Use pull, check or push");
await step();
