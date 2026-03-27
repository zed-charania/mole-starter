import type Anthropic from "@anthropic-ai/sdk";

export type MessageRole = "user" | "assistant";

export interface AgentMessage {
  role: MessageRole;
  content: string;
}

export interface AgentTool {
  name: string;
  description: string;
  inputSchema: {
    type: "object";
    properties: Record<string, unknown>;
    required?: string[];
  };
  handler: (input: Record<string, unknown>) => Promise<unknown>;
}

export interface AgentConfig {
  name: string;
  description: string;
  systemPrompt: string;
  model?: string;
  maxTokens?: number;
  maxIterations?: number;
  tools?: AgentTool[];
}

export interface AgentRunOptions {
  input: string;
  conversationHistory?: AgentMessage[];
}

export interface AgentRunResult {
  output: string;
  toolCallCount: number;
  iterationCount: number;
  conversationHistory: AgentMessage[];
  usage?: Anthropic.Usage;
}
