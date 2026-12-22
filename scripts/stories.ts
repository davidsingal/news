// Steps of the scheduled task of Claude, see automation/judge-stories.md:
//   pnpm stories pull         downloads the news and writes the list of items to judge
//   pnpm stories push         checks and uploads the judgement, and writes the list of stories that need a text
//   pnpm stories push-texts   checks and uploads the texts
// With STORIES_OFFLINE=1 nothing is downloaded or uploaded: news.json must be in the folder.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { readExchange, writeExchange } from "../lib/exchange.ts";
import { joinJudgements, type Judgement, listCandidates, readAnswer } from "../lib/judgement.ts";
import { getCandidates, getPending, knownItems } from "../lib/news.ts";
import type { Snapshot } from "../lib/snapshot.ts";
import { listPending, type PendingStory, readTexts, type StoryText } from "../lib/texts.ts";

const DIR = process.env.STORIES_DIR || ".stories";
const offline = process.env.STORIES_OFFLINE === "1";
const at = (name: string) => `${DIR}/${name}`;

const readJson = <T>(name: string) => JSON.parse(readFileSync(at(name), "utf8")) as T;
const writeJson = (name: string, content: unknown) => writeFileSync(at(name), JSON.stringify(content));

async function upload(refreshedAt: number, judgement: Judgement, texts?: StoryText[]) {
  if (!offline) await writeExchange("answer.json", { refreshedAt, judgement, texts });
}

function report(problems: string[], name: string) {
  for (const problem of problems) console.error(problem);
  if (problems.length > 0) throw new Error(`Fix ${problems.length} problems in ${at(name)} and repeat this step`);
}

async function pull() {
  mkdirSync(DIR, { recursive: true });
  const news = offline ? readJson<Snapshot>("news.json") : await readExchange("news.json");
  if (!news) throw new Error("There are no news to judge");
  writeJson("news.json", news);
  const candidates = getCandidates(news);
  writeFileSync(at("items.txt"), `${listCandidates(candidates).trim()}\n`);
  for (const name of ["answer.json", "texts.json"]) if (!existsSync(at(name))) writeJson(name, {});
  console.log(`${candidates.length} items in ${at("items.txt")}. Write the answer to ${at("answer.json")}`);
}

async function push() {
  const news = readJson<Snapshot>("news.json");
  const { judgement, problems } = readAnswer(readJson("answer.json"), getCandidates(news));
  report(problems, "answer.json");
  await upload(news.refreshedAt, judgement);
  const pending = getPending({ ...news, judgement: joinJudgements(news.judgement, judgement, knownItems(news)) });
  writeJson("judged.json", { judgement, pending });
  writeFileSync(at("pending.txt"), `${listPending(pending)}\n`);
  console.log(`Uploaded ${judgement.groups.length} groups. ${pending.length} stories need a text, in ${at("pending.txt")}`);
}

async function pushTexts() {
  const { refreshedAt } = readJson<Snapshot>("news.json");
  const { judgement, pending } = readJson<{ judgement: Judgement; pending: PendingStory[] }>("judged.json");
  const { texts, problems } = readTexts(readJson("texts.json"), pending);
  // The valid ones go up even if the others cannot be fixed.
  await upload(refreshedAt, judgement, texts);
  console.log(`Uploaded ${texts.length} of ${pending.length} texts`);
  report(problems, "texts.json");
}

const steps: Record<string, () => Promise<void>> = { pull, push, "push-texts": pushTexts };
const step = steps[process.argv[2] ?? ""];
if (!step) throw new Error("Use pull, push or push-texts");
await step();
