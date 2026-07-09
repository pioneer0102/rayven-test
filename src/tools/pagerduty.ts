import { z } from "zod";
import { getConfig } from "../config.js";
import { getJson } from "../utils/http.js";
import { ToolResult } from "./types.js";

const pagerdutyIncidentSchema = z.object({
  incidents: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      status: z.string(),
      urgency: z.string().optional(),
      created_at: z.string(),
      html_url: z.string().optional(),
    }),
  ),
});

export async function listPagerdutyIncidents(args: { limit?: number }): Promise<ToolResult> {
  const config = getConfig();
  if (!config.PAGERDUTY_API_KEY) {
    return {
      ok: false,
      summary: "PAGERDUTY_API_KEY is not set.",
      data: { incidents: [] },
    };
  }

  const limit = Math.min(Math.max(args.limit ?? 5, 1), 20);
  const url = `${config.PAGERDUTY_BASE_URL}/incidents?limit=${limit}&sort_by=created_at:desc`;

  const response = await getJson<unknown>(url, {
    headers: {
      Authorization: `Token token=${config.PAGERDUTY_API_KEY}`,
      Accept: "application/vnd.pagerduty+json;version=2",
    },
  });

  const parsed = pagerdutyIncidentSchema.parse(response);
  const openCount = parsed.incidents.filter((incident) => incident.status !== "resolved").length;

  return {
    ok: true,
    summary: `Fetched ${parsed.incidents.length} PagerDuty incidents (${openCount} open).`,
    data: parsed,
  };
}
