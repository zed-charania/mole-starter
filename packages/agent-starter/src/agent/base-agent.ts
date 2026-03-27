import Anthropic from "@anthropic-ai/sdk";
import { logger } from "../monitoring/logger";
import type {
  AgentConfig,
  AgentRunOptions,
  AgentRunResult,
  AgentTool,
  AgentMessage,
} from "./types";

const DEFAULT_MODEL = "claude-sonnet-4-6";
const DEFAULT_MAX_TOKENS = 4096;
const DEFAULT_MAX_ITERATIONS = 10;

export class BaseAgent {
  protected client: Anthropic;
  protected config: Required<AgentConfig>;

  constructor(config: AgentConfig) {
    this.client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    this.config = {
      model: DEFAULT_MODEL,
      maxTokens: DEFAULT_MAX_TOKENS,
      maxIterations: DEFAULT_MAX_ITERATIONS,
      tools: [],
      ...config,
    };
  }

  async run(options: AgentRunOptions): Promise<AgentRunResult> {
    const { input, conversationHistory = [] } = options;
    const messages: AgentMessage[] = [
      ...conversationHistory,
      { role: "user", content: input },
    ];

    let iterationCount = 0;
    let toolCallCount = 0;
    let finalOutput = "";
    let lastUsage: Anthropic.Usage | undefined;

    logger.info({ agent: this.config.name, input }, "Agent run started");

    while (iterationCount < this.config.maxIterations) {
      iterationCount++;

      const response = await this.client.messages.create({
        model: this.config.model,
        max_tokens: this.config.maxTokens,
        system: this.config.systemPrompt,
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
        tools: this.buildToolSchemas(),
      });

      lastUsage = response.usage;

      // Collect text output
      const textBlocks = response.content.filter((b) => b.type === "text");
      const toolUseBlocks = response.content.filter(
        (b) => b.type === "tool_use"
      );

      if (textBlocks.length > 0) {
        finalOutput = textBlocks.map((b) => (b as Anthropic.TextBlock).text).join("\n");
      }

      // Done — no tool calls
      if (response.stop_reason === "end_turn" || toolUseBlocks.length === 0) {
        messages.push({ role: "assistant", content: finalOutput });
        break;
      }

      // Push assistant turn with tool use blocks
      messages.push({
        role: "assistant",
        content: JSON.stringify(response.content),
      });

      // Execute tools and push results
      const toolResults: Anthropic.ToolResultBlockParam[] = [];
      for (const block of toolUseBlocks) {
        const toolUse = block as Anthropic.ToolUseBlock;
        toolCallCount++;

        const result = await this.executeTool(
          toolUse.name,
          toolUse.input as Record<string, unknown>
        );

        toolResults.push({
          type: "tool_result",
          tool_use_id: toolUse.id,
          content: JSON.stringify(result),
        });
      }

      messages.push({
        role: "user",
        content: JSON.stringify(toolResults),
      });
    }

    logger.info(
      { agent: this.config.name, iterationCount, toolCallCount },
      "Agent run completed"
    );

    return {
      output: finalOutput,
      toolCallCount,
      iterationCount,
      conversationHistory: messages,
      usage: lastUsage,
    };
  }

  private buildToolSchemas(): Anthropic.Tool[] {
    return this.config.tools.map((tool) => ({
      name: tool.name,
      description: tool.description,
      input_schema: tool.inputSchema,
    }));
  }

  private async executeTool(
    name: string,
    input: Record<string, unknown>
  ): Promise<unknown> {
    const tool = this.config.tools.find((t) => t.name === name);
    if (!tool) {
      throw new Error(`Tool not found: ${name}`);
    }

    logger.info({ agent: this.config.name, tool: name, input }, "Executing tool");

    try {
      const result = await tool.handler(input);
      logger.info({ agent: this.config.name, tool: name }, "Tool executed successfully");
      return result;
    } catch (err) {
      logger.error({ agent: this.config.name, tool: name, err }, "Tool execution failed");
      throw err;
    }
  }

  registerTool(tool: AgentTool): void {
    this.config.tools.push(tool);
  }
}
