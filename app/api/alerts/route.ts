import { getAlerts } from "../../../lib/alerts.ts";

export const dynamic = "force-dynamic";

export async function GET() {
  const body = await getAlerts();
  const complete = body.zones.every(({ ok }) => ok);
  return Response.json(body, {
    // Five minutes at most and never stale: an old "no alerts" would be misleading.
    headers: { "Cache-Control": complete ? "public, max-age=0, s-maxage=300, must-revalidate" : "no-store" },
  });
}
