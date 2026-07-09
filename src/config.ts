import "dotenv/config";
import { z } from "zod";

const configSchema = z.object({
  OPENAI_API_KEY: z.string().min(1, "OPENAI_API_KEY is required"),
  OPENAI_MODEL: z.string().default("gpt-4o-mini"),
  OPENAI_EMBEDDING_MODEL: z.string().default("text-embedding-3-small"),

  PAGERDUTY_API_KEY: z.string().optional(),
  PAGERDUTY_BASE_URL: z.string().url().default("https://api.pagerduty.com"),

  DATADOG_API_KEY: z.string().optional(),
  DATADOG_APP_KEY: z.string().optional(),
  DATADOG_SITE: z.string().default("datadoghq.com"),

  SLACK_BOT_TOKEN: z.string().optional(),
  SLACK_CHANNEL_ID: z.string().optional(),

  STATUSPAGE_SUMMARY_URL: z.string().url().default("https://www.githubstatus.com/api/v2/summary.json"),

  AGENT_DEBUG: z
    .string()
    .default("false")
    .transform((value) => value === "true"),
  MAX_AGENT_STEPS: z
    .string()
    .default("8")
    .transform((value) => Number.parseInt(value, 10))
    .pipe(z.number().int().min(1).max(20)),
  TOOL_TIMEOUT_MS: z
    .string()
    .default("15000")
    .transform((value) => Number.parseInt(value, 10))
    .pipe(z.number().int().min(1000).max(60000)),
});

export type AppConfig = z.infer<typeof configSchema>;

let cachedConfig: AppConfig | null = null;

export function getConfig(): AppConfig {
  if (cachedConfig) {
    return cachedConfig;
  }

  const parsed = configSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("\n");
    throw new Error(`Invalid environment variables:\n${issues}`);
  }

  cachedConfig = parsed.data;
  return cachedConfig;
}
