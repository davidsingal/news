import { handleSchedule } from "@vercel/schedules";
import { revalidatePath } from "next/cache";
import { publishAnswer } from "../../../lib/refresh.ts";

export const maxDuration = 60;

/** Private, like the refresh. It runs after the scheduled task of Claude has had time to answer. */
export const POST = handleSchedule(async ({ name }) => {
  const result = await publishAnswer();
  if (!result) {
    console.warn(`[stories] ${name}: no answer for the current news`);
    return;
  }
  revalidatePath("/", "layout");
  console.log(`[stories] ${name}: ${result.groups} groups, ${result.kinds} items judged, ${result.texts} texts`);
  if (result.problems.length > 0) console.warn(`[stories] left out: ${result.problems.slice(0, 10).join("; ")}`);
});
