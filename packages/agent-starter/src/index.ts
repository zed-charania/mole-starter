import "dotenv/config";

// Agent core
export { BaseAgent } from "./agent/base-agent";
export { AgentRunner } from "./agent/agent-runner";
export type {
  AgentConfig,
  AgentTool,
  AgentMessage,
  AgentRunOptions,
  AgentRunResult,
} from "./agent/types";

// Integrations
export { ApiClient } from "./integrations/api/api-client";
export type { ApiClientConfig, ApiResponse } from "./integrations/api/api-client";
export {
  DbClient,
  InMemoryDbAdapter,
} from "./integrations/database/db-client";
export type { DbRecord, DbAdapter } from "./integrations/database/db-client";
export { MessageQueue, queue } from "./integrations/messaging/message-queue";
export type { Message, MessageHandler } from "./integrations/messaging/message-queue";

// Monitoring
export { logger } from "./monitoring/logger";
export { metrics } from "./monitoring/metrics";
export { registerHealthCheck, createHealthRouter } from "./monitoring/health";
export type { HealthCheck } from "./monitoring/health";

// Server
export { createHttpServer } from "./server/http-server";
export type { WebhookEvent, WebhookHandler, HttpServerConfig } from "./server/http-server";
