// Compares how stories are grouped with the pairs judged by hand:
//   pnpm measure:stories                 the rules alone
//   pnpm measure:stories export <dir>    writes the headlines as a task for Claude
//   pnpm measure:stories answer <dir>    the rules plus the answer of Claude in that folder
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { listCandidates, readAnswer } from "../lib/judgement.ts";
import { CANDIDATES, measure } from "../test/measure.ts";

const [action, dir = ""] = process.argv.slice(2);
if (action === "export") {
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/candidates.json`, JSON.stringify({ refreshedAt: 0, candidates: CANDIDATES }));
  writeFileSync(`${dir}/items.txt`, `${listCandidates(CANDIDATES).trim()}\n`);
} else {
  const answer = action === "answer" ? readAnswer(JSON.parse(readFileSync(`${dir}/answer.json`, "utf8")), CANDIDATES) : undefined;
  for (const problem of answer?.problems ?? []) console.log(`Not valid: ${problem}`);
  const { found, missed, wrong, doubtful } = measure(answer?.judgement);
  const show = (label: string, pairs: [string, string][]) => {
    console.log(`\n${label}: ${pairs.length}`);
    for (const [a, b] of pairs) console.log(`  ${a}\n    ${b}`);
  };
  show("Wrongly merged", wrong);
  show("Missed", missed);
  show("Doubtful and merged", doubtful);
  console.log(`\nFound ${found.length} of ${found.length + missed.length} repeated stories, ${wrong.length} wrong merges`);
}
