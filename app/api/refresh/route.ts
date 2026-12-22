import { handleSchedule } from "@vercel/schedules";
import { revalidatePath } from "next/cache";
import { refreshSnapshot } from "../../../lib/snapshot.ts";

export const maxDuration = 60;

/** Private: the trigger in vercel.json leaves it without a public URL. */
export const POST = handleSchedule(async ({ name }) => {
  const { sources, answered } = await refreshSnapshot();
  revalidatePath("/", "layout");
  console.log(`[refresh] ${name}: ${answered} of ${sources} sources answered`);
});
