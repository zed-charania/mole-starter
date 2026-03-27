import express from "express";
import type { Request, Response, NextFunction } from "express";
import { createHealthRouter } from "../monitoring/health";
import { logger } from "../monitoring/logger";
import { metrics } from "../monitoring/metrics";

export interface WebhookEvent {
  type: string;
  payload: unknown;
  source?: string;
}

export type WebhookHandler = (event: WebhookEvent) => Promise<{ ok: boolean; message?: string }>;

export interface HttpServerConfig {
  port?: number;
  webhookPath?: string;
  webhookSecret?: string;
}

export function createHttpServer(
  config: HttpServerConfig,
  webhookHandlers: Map<string, WebhookHandler>
) {
  const app = express();
  const port = config.port ?? parseInt(process.env.PORT ?? "3000", 10);

  app.use(express.json());

  // Request logging middleware
  app.use((req: Request, _res: Response, next: NextFunction) => {
    logger.debug({ method: req.method, path: req.path }, "Incoming request");
    metrics.increment("http_requests_total", { method: req.method, path: req.path });
    next();
  });

  // Health + metrics routes
  app.use(createHealthRouter());

  // Webhook endpoint
  const webhookPath = config.webhookPath ?? "/webhook";
  app.post(webhookPath, async (req: Request, res: Response) => {
    const event = req.body as WebhookEvent;
    if (!event?.type) {
      res.status(400).json({ error: "Missing event type" });
      return;
    }

    const handler = webhookHandlers.get(event.type);
    if (!handler) {
      logger.warn({ type: event.type }, "No webhook handler registered for event type");
      res.status(200).json({ ok: true, message: "No handler registered" });
      return;
    }

    try {
      const result = await handler(event);
      res.json(result);
    } catch (err) {
      logger.error({ type: event.type, err }, "Webhook handler error");
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Error handler
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    logger.error({ err }, "Unhandled server error");
    res.status(500).json({ error: "Internal server error" });
  });

  const server = app.listen(port, () => {
    logger.info({ port }, "HTTP server started");
  });

  return { app, server };
}
