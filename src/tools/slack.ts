import { z } from "zod";
import { getConfig } from "../config.js";
import { ToolResult } from "./types.js";

const slackResponseSchema = z.object({
  ok: z.boolean(),
  ts: z.string().optional(),
  error: z.string().optional(),
});

export async function postSlackDraft(args: { text: string; channelId?: string }): Promise<ToolResult> {
  const config = getConfig();
  if (!config.SLACK_BOT_TOKEN) {
    return {
      ok: false,
      summary: "SLACK_BOT_TOKEN is not set.",
      data: null,
    };
  }

  const channel = args.channelId ?? config.SLACK_CHANNEL_ID;
  if (!channel) {
    return {
      ok: false,
      summary: "No Slack channel configured.",
      data: null,
    };
  }

  // Do not retry chat.postMessage here. A retry without an idempotency key can duplicate messages.
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.TOOL_TIMEOUT_MS);

  let parsed: z.infer<typeof slackResponseSchema>;
  try {
    const response = await fetch("https://slack.com/api/chat.postMessage", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.SLACK_BOT_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        channel,
        text: args.text,
        unfurl_links: false,
        unfurl_media: false,
      }),
      signal: controller.signal,
    });

    const bodyText = await response.text();
    const json = JSON.parse(bodyText) as unknown;
    parsed = slackResponseSchema.parse(json);
  } catch (error) {
    return {
      ok: false,
      summary: error instanceof Error ? `Slack request failed: ${error.message}` : "Slack request failed",
      data: null,
    };
  } finally {
    clearTimeout(timeout);
  }

  return {
    ok: parsed.ok,
    summary: parsed.ok ? `Draft posted to Slack channel ${channel}.` : `Slack error: ${parsed.error ?? "unknown"}`,
    data: parsed,
  };
}
