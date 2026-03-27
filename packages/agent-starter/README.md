# Agent Starter Kit

A production-ready foundation for deploying Claude-based AI agents. Built for fast delivery of Tier 1 Agent Sprint engagements and reuse across Tier 2/3 retainer clients.

## What's Included

| Module | Purpose |
|---|---|
| `BaseAgent` | Agentic loop over Claude with tool execution |
| `AgentRunner` | Wraps agent with lifecycle hooks and error handling |
| `ApiClient` | REST integration for external APIs |
| `DbClient` | Database abstraction with in-memory default |
| `MessageQueue` | Pub/sub for event-driven workflows |
| `logger` | Structured logging (pino) |
| `metrics` | In-memory metrics with `/metrics` endpoint |
| `health` | `/health` endpoint for monitoring |
| `createHttpServer` | Express server with health + webhook routes |

## Quick Start

### 1. Install dependencies

```bash
npm install
cp ../../.env.example .env
# Edit .env: set ANTHROPIC_API_KEY
```

### 2. Build a simple agent

```typescript
import { BaseAgent, ApiClient } from "@agentic/agent-starter";

const client = new ApiClient({ baseUrl: "https://api.example.com" });

const agent = new BaseAgent({
  name: "support-triage",
  description: "Triages incoming support tickets",
  systemPrompt: `You are a support triage agent. Categorize tickets and assign priorities.`,
  tools: [
    {
      name: "get_ticket",
      description: "Fetch a support ticket by ID",
      inputSchema: {
        type: "object",
        properties: { id: { type: "string" } },
        required: ["id"],
      },
      handler: async ({ id }) => {
        const { data } = await client.get(`/tickets/${id}`);
        return data;
      },
    },
  ],
});

const result = await agent.run({ input: "Triage ticket #1234" });
console.log(result.output);
```

### 3. Add a webhook trigger

```typescript
import { createHttpServer } from "@agentic/agent-starter";
import { AgentRunner } from "@agentic/agent-starter";

const runner = new AgentRunner({ agent: agentConfig });
const handlers = new Map();

handlers.set("ticket.created", async (event) => {
  const result = await runner.run({ input: JSON.stringify(event.payload) });
  return { ok: true, message: result.output };
});

createHttpServer({ port: 3000 }, handlers);
```

### 4. Run locally

```bash
npm run dev
```

The server starts at `http://localhost:3000` with:
- `GET /health` — health check
- `GET /metrics` — agent metrics
- `POST /webhook` — event intake

## Swap in a Real Database

The default `InMemoryDbAdapter` is for local dev. For production:

```typescript
import { DbClient } from "@agentic/agent-starter";
import type { DbAdapter, DbRecord } from "@agentic/agent-starter";

// Implement DbAdapter for your database
class PostgresAdapter implements DbAdapter {
  async get(table: string, id: string) { /* ... */ }
  async list(table: string, filter?: Record<string, unknown>) { /* ... */ }
  async upsert(table: string, record: DbRecord) { /* ... */ }
  async delete(table: string, id: string) { /* ... */ }
}

const db = new DbClient(new PostgresAdapter());
```

## Production Checklist

- [ ] Set `ANTHROPIC_API_KEY` in environment
- [ ] Set `NODE_ENV=production`
- [ ] Replace `InMemoryDbAdapter` with a real DB adapter
- [ ] Replace `MessageQueue` with SQS/Redis if cross-process messaging is needed
- [ ] Wire `/metrics` endpoint to your monitoring system (Datadog, Grafana, etc.)
- [ ] Set up uptime monitoring on `/health`
- [ ] Configure log shipping (stdout JSON → log aggregator)
- [ ] Review and test the runbook in `templates/runbook.md`

## Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `ANTHROPIC_API_KEY` | Yes | — | Claude API key |
| `PORT` | No | `3000` | HTTP server port |
| `NODE_ENV` | No | `development` | `production` enables JSON logs |
| `LOG_LEVEL` | No | `info` | `debug`, `info`, `warn`, `error` |
| `SERVICE_NAME` | No | `agent` | Appears in log records |
