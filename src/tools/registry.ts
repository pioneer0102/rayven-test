import OpenAI from "openai";
import { z } from "zod";
import { searchDatadogEvents } from "./datadog.js";
import { listPagerdutyIncidents } from "./pagerduty.js";
import { searchRunbook } from "./runbookSearch.js";
import { postSlackDraft } from "./slack.js";
import { checkStatuspage } from "./statuspage.js";
import { ToolResult } from "./types.js";

export type ToolSpec = {
  name: string;
  description: string;
  inputSchema: z.ZodObject<z.ZodRawShape>;
  parameters: Record<string, unknown>;
  execute: (args: unknown) => Promise<ToolResult>;
};

export function createToolRegistry(openai: OpenAI): ToolSpec[] {
  const pagerDutyArgs = z.object({
    limit: z.number().int().min(1).max(20).optional(),
  });

  const datadogArgs = z.object({
    query: z.string().min(1),
    hours: z.number().int().min(1).max(24).optional(),
  });

  const runbookArgs = z.object({
    query: z.string().min(2),
    topK: z.number().int().min(1).max(8).optional(),
  });

  const slackArgs = z.object({
    text: z.string().min(10),
    channelId: z.string().optional(),
  });

  return [
    {
      name: "check_statuspage",
      description: "Check status summary from external status page endpoint.",
      inputSchema: z.object({}),
      parameters: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: async () => checkStatuspage(),
    },
    {
      name: "list_pagerduty_incidents",
      description: "Fetch recent incidents from PagerDuty for triage context.",
      inputSchema: pagerDutyArgs,
      parameters: {
        type: "object",
        properties: {
          limit: { type: "number", minimum: 1, maximum: 20 },
        },
      },
      execute: async (args) => listPagerdutyIncidents(pagerDutyArgs.parse(args)),
    },
    {
      name: "search_datadog_events",
      description: "Search Datadog events with tag-like query and recent window in hours.",
      inputSchema: datadogArgs,
      parameters: {
        type: "object",
        properties: {
          query: { type: "string" },
          hours: { type: "number", minimum: 1, maximum: 24 },
        },
        required: ["query"],
      },
      execute: async (args) => searchDatadogEvents(datadogArgs.parse(args)),
    },
    {
      name: "search_runbook",
      description: "Search local runbook index using vector retrieval and lexical matching.",
      inputSchema: runbookArgs,
      parameters: {
        type: "object",
        properties: {
          query: { type: "string" },
          topK: { type: "number", minimum: 1, maximum: 8 },
        },
        required: ["query"],
      },
      execute: async (args) => searchRunbook(openai, runbookArgs.parse(args)),
    },
    {
      name: "post_slack_draft",
      description: "Post incident update draft to Slack channel.",
      inputSchema: slackArgs,
      parameters: {
        type: "object",
        properties: {
          text: { type: "string" },
          channelId: { type: "string" },
        },
        required: ["text"],
      },
      execute: async (args) => postSlackDraft(slackArgs.parse(args)),
    },
  ];
}
