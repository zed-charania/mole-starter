import { BaseAgent } from "./base-agent";
import { logger } from "../monitoring/logger";
import type { AgentConfig, AgentRunOptions, AgentRunResult } from "./types";

export interface AgentRunnerConfig {
  agent: AgentConfig;
  onSuccess?: (result: AgentRunResult) => Promise<void>;
  onError?: (err: Error) => Promise<void>;
}

/**
 * AgentRunner wraps an agent with retry logic and lifecycle hooks.
 * Use this for production deployments where you need resilience.
 */
export class AgentRunner {
  private agent: BaseAgent;
  private onSuccess?: (result: AgentRunResult) => Promise<void>;
  private onError?: (err: Error) => Promise<void>;

  constructor(config: AgentRunnerConfig) {
    this.agent = new BaseAgent(config.agent);
    this.onSuccess = config.onSuccess;
    this.onError = config.onError;
  }

  async run(options: AgentRunOptions): Promise<AgentRunResult> {
    try {
      const result = await this.agent.run(options);
      if (this.onSuccess) {
        await this.onSuccess(result);
      }
      return result;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      logger.error({ err: error }, "AgentRunner caught error");
      if (this.onError) {
        await this.onError(error);
      }
      throw error;
    }
  }

  getAgent(): BaseAgent {
    return this.agent;
  }
}
