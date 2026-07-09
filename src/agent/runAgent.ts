import OpenAI from "openai";
import { ChatCompletionMessageParam } from "openai/resources/chat/completions";
import { getConfig } from "../config.js";
import { createToolRegistry } from "../tools/registry.js";
import { createLogger } from "../utils/logger.js";
import { SYSTEM_PROMPT } from "./systemPrompt.js";

export async function runAgent(userInput: string): Promise<string> {
  const config = getConfig();
  const logger = createLogger();
  const openai = new OpenAI({ apiKey: config.OPENAI_API_KEY });
  const tools = createToolRegistry(openai);

  const messages: ChatCompletionMessageParam[] = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: userInput },
  ];

  for (let step = 1; step <= config.MAX_AGENT_STEPS; step += 1) {
    const completion = await openai.chat.completions.create({
      model: config.OPENAI_MODEL,
      messages,
      tools: tools.map((tool) => ({
        type: "function",
        function: {
          name: tool.name,
          description: tool.description,
          parameters: tool.parameters,
        },
      })),
      tool_choice: "auto",
      temperature: 0.1,
    });

    const message = completion.choices[0]?.message;
    if (!message) {
      throw new Error("Model returned no message.");
    }

    messages.push(message);

    if (config.AGENT_DEBUG) {
      logger.debug({ step, message }, "Agent step response");
    }

    const toolCalls = message.tool_calls ?? [];
    if (toolCalls.length === 0) {
      const content = typeof message.content === "string" ? message.content : "";
      return content || "No response generated.";
    }

    for (const call of toolCalls) {
      const tool = tools.find((candidate) => candidate.name === call.function.name);
      if (!tool) {
        messages.push({
          role: "tool",
          tool_call_id: call.id,
          content: JSON.stringify({ ok: false, error: `Unknown tool: ${call.function.name}` }),
        });
        continue;
      }

      let args: unknown = {};
      try {
        args = call.function.arguments ? JSON.parse(call.function.arguments) : {};
      } catch {
        args = {};
      }

      try {
        const result = await tool.execute(args);
        messages.push({
          role: "tool",
          tool_call_id: call.id,
          content: JSON.stringify(result),
        });
      } catch (error) {
        messages.push({
          role: "tool",
          tool_call_id: call.id,
          content: JSON.stringify({
            ok: false,
            error: error instanceof Error ? error.message : "Unknown tool execution error",
          }),
        });
      }
    }
  }

  throw new Error(`Agent stopped after reaching max steps (${config.MAX_AGENT_STEPS}).`);
}
