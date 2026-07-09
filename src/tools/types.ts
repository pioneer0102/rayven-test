export type ToolContext = {
  requestId: string;
  now: string;
};

export type ToolResult = {
  ok: boolean;
  summary: string;
  data: unknown;
};
