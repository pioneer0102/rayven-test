import { z } from "zod";
import { getConfig } from "../config.js";
import { getJson } from "../utils/http.js";
import { ToolResult } from "./types.js";

const statusSchema = z.object({
  page: z.object({
    id: z.string(),
    name: z.string(),
    updated_at: z.string(),
  }),
  status: z.object({
    indicator: z.string(),
    description: z.string(),
  }),
  incidents: z.array(z.record(z.unknown())).optional(),
  components: z.array(z.record(z.unknown())).optional(),
});

export async function checkStatuspage(): Promise<ToolResult> {
  const config = getConfig();
  const payload = await getJson<unknown>(config.STATUSPAGE_SUMMARY_URL);
  const parsed = statusSchema.parse(payload);

  const incidentsCount = parsed.incidents?.length ?? 0;

  return {
    ok: true,
    summary: `${parsed.page.name}: ${parsed.status.description} (incidents: ${incidentsCount})`,
    data: parsed,
  };
}
