import { z } from "zod";
import { getConfig } from "../config.js";
import { getJson } from "../utils/http.js";
import { ToolResult } from "./types.js";

const eventSchema = z.object({
  events: z.array(
    z.object({
      id: z.number(),
      title: z.string(),
      date_happened: z.number(),
      priority: z.string().optional(),
      alert_type: z.string().optional(),
      text: z.string().optional(),
    }),
  ),
});

export async function searchDatadogEvents(args: { query: string; hours?: number }): Promise<ToolResult> {
  const config = getConfig();
  if (!config.DATADOG_API_KEY || !config.DATADOG_APP_KEY) {
    return {
      ok: false,
      summary: "DATADOG_API_KEY or DATADOG_APP_KEY is not set.",
      data: { events: [] },
    };
  }

  const hours = Math.min(Math.max(args.hours ?? 4, 1), 24);
  const end = Math.floor(Date.now() / 1000);
  const start = end - hours * 3600;
  const site = config.DATADOG_SITE;
  const url = `https://api.${site}/api/v1/events?start=${start}&end=${end}&tags=${encodeURIComponent(args.query)}`;

  const response = await getJson<unknown>(url, {
    headers: {
      "DD-API-KEY": config.DATADOG_API_KEY,
      "DD-APPLICATION-KEY": config.DATADOG_APP_KEY,
    },
  });

  const parsed = eventSchema.parse(response);
  return {
    ok: true,
    summary: `Fetched ${parsed.events.length} Datadog events for last ${hours}h.`,
    data: parsed,
  };
}
