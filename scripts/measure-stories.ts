// Compares how stories are grouped with the pairs judged by hand: `pnpm measure:stories`.
import { measure } from "../test/measure.ts";

const { found, missed, wrong, doubtful } = measure();
const show = (label: string, pairs: [string, string][]) => {
  console.log(`\n${label}: ${pairs.length}`);
  for (const [a, b] of pairs) console.log(`  ${a}\n    ${b}`);
};
show("Wrongly merged", wrong);
show("Missed", missed);
show("Doubtful and merged", doubtful);
console.log(`\nFound ${found.length} of ${found.length + missed.length} repeated stories, ${wrong.length} wrong merges`);
