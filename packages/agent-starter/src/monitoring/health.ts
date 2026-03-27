import type { Request, Response, Router } from "express";
import { Router as createRouter } from "express";
import { metrics } from "./metrics";

export interface HealthCheck {
  name: string;
  check: () => Promise<{ healthy: boolean; detail?: string }>;
}

const checks: HealthCheck[] = [];

export function registerHealthCheck(check: HealthCheck): void {
  checks.push(check);
}

export function createHealthRouter(): Router {
  const router = createRouter();

  router.get("/health", async (_req: Request, res: Response) => {
    const results = await Promise.all(
      checks.map(async (c) => {
        try {
          const result = await c.check();
          return { name: c.name, ...result };
        } catch (err) {
          return {
            name: c.name,
            healthy: false,
            detail: err instanceof Error ? err.message : String(err),
          };
        }
      })
    );

    const allHealthy = results.every((r) => r.healthy);
    res.status(allHealthy ? 200 : 503).json({
      status: allHealthy ? "ok" : "degraded",
      timestamp: new Date().toISOString(),
      checks: results,
    });
  });

  router.get("/metrics", (_req: Request, res: Response) => {
    res.json(metrics.snapshot());
  });

  return router;
}
