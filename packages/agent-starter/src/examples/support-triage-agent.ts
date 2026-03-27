/**
 * Example: Support Ticket Triage Agent
 *
 * This is a reference implementation for an Agent Sprint.
 * Copy this file into a new `packages/<client>-agent/` and customize.
 */

import "dotenv/config";
import {
  AgentRunner,
  ApiClient,
  DbClient,
  InMemoryDbAdapter,
  createHttpServer,
  registerHealthCheck,
  logger,
} from "../index";
import type { AgentConfig, WebhookHandler } from "../index";

// --- Dependencies ---

const apiClient = new ApiClient({
  baseUrl: process.env.CLIENT_API_URL ?? "https://api.example.com",
  headers: {
    Authorization: `Bearer ${process.env.CLIENT_API_KEY ?? ""}`,
  },
});

const db = new DbClient(new InMemoryDbAdapter());

// --- Agent Definition ---

const agentConfig: AgentConfig = {
  name: "support-triage",
  description: "Categorizes and prioritizes incoming support tickets",
  systemPrompt: `You are a support triage agent for a SaaS product.

Your job:
1. Read the ticket content
2. Categorize it (bug, feature-request, billing, general)
3. Assign a priority (critical, high, medium, low)
4. Draft a first response for the support team

Respond with a JSON object:
{
  "category": "...",
  "priority": "...",
  "summary": "...",
  "suggestedResponse": "..."
}`,
  tools: [
    {
      name: "get_customer",
      description: "Look up customer account details by email",
      inputSchema: {
        type: "object",
        properties: {
          email: { type: "string", description: "Customer email address" },
        },
        required: ["email"],
      },
      handler: async ({ email }) => {
        const { data } = await apiClient.get("/customers", {
          email: email as string,
        });
        return data;
      },
    },
    {
      name: "get_ticket_history",
      description: "Get previous tickets from this customer",
      inputSchema: {
        type: "object",
        properties: {
          customerId: { type: "string" },
        },
        required: ["customerId"],
      },
      handler: async ({ customerId }) => {
        return db.list("tickets", { customerId });
      },
    },
  ],
};

// --- Runner ---

const runner = new AgentRunner({
  agent: agentConfig,
  onSuccess: async (result) => {
    logger.info(
      { toolCalls: result.toolCallCount, iterations: result.iterationCount },
      "Triage completed"
    );
  },
});

// --- Webhook Handlers ---

const webhookHandlers = new Map<string, WebhookHandler>();

webhookHandlers.set("ticket.created", async (event) => {
  const ticket = event.payload as { id: string; subject: string; body: string; customerEmail: string };

  logger.info({ ticketId: ticket.id }, "Processing new ticket");

  const result = await runner.run({
    input: `Triage this support ticket:
Subject: ${ticket.subject}
Customer: ${ticket.customerEmail}
Body: ${ticket.body}`,
  });

  // Save triage result
  await db.upsert("triage_results", {
    id: ticket.id,
    ticketId: ticket.id,
    result: result.output,
    triagedat: new Date().toISOString(),
  });

  return { ok: true, message: result.output };
});

// --- Health Checks ---

registerHealthCheck({
  name: "anthropic_api",
  check: async () => {
    // Lightweight check — verify key is set
    const hasKey = Boolean(process.env.ANTHROPIC_API_KEY);
    return { healthy: hasKey, detail: hasKey ? undefined : "ANTHROPIC_API_KEY not set" };
  },
});

// --- Start Server ---

createHttpServer({ port: parseInt(process.env.PORT ?? "3000", 10) }, webhookHandlers);
