import { NextRequest } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { readDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await getSessionFromRequest(req))) {
    return new Response("Unauthorized", { status: 401 });
  }

  const stream = new ReadableStream({
    start(controller) {
      const send = (data: unknown) => {
        controller.enqueue(`data: ${JSON.stringify(data)}\n\n`);
      };

      const tick = () => {
        try {
          const db = readDb();
          const agents = [...db.agents].sort((a, b) => {
            const order = { running: 0, idle: 1, error: 2, stopped: 3 };
            return (order[a.status] ?? 9) - (order[b.status] ?? 9) || a.name.localeCompare(b.name);
          });
          const pendingApprovals = db.outputs.filter(
            (o) => o.needs_approval && o.approval_status === "pending"
          ).length;
          const activeRequests = db.requests.filter(
            (r) => r.status === "submitted" || r.status === "in_progress"
          ).length;

          send({ agents, pendingApprovals, activeRequests });
        } catch {
          // ignore transient read errors
        }
      };

      tick();
      const interval = setInterval(tick, 5000);

      req.signal.addEventListener("abort", () => {
        clearInterval(interval);
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
