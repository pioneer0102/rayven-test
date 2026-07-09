import OpenAI from "openai";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { getConfig } from "../config.js";
import { createToolRegistry } from "../tools/registry.js";

async function main() {
  const config = getConfig();
  const openai = new OpenAI({ apiKey: config.OPENAI_API_KEY });
  const tools = createToolRegistry(openai);

  const server = new McpServer({
    name: "rayven-oncall-tools",
    version: "1.0.0",
  });

  for (const tool of tools) {
    server.tool(
      tool.name,
      tool.description,
      tool.inputSchema.shape,
      async (args) => {
        const result = await tool.execute(args);

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      },
    );
  }

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
