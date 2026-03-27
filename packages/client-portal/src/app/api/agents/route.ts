import { NextRequest, NextResponse } from "next/server";
import { readDb, updateDb } from "@/lib/db";
import { getSessionFromRequest } from "@/lib/auth";

export async function GET(req: NextRequest) {
  if (!(await getSessionFromRequest(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = readDb();
  const agents = [...db.agents].sort((a, b) => {
    const order = { running: 0, idle: 1, error: 2, stopped: 3 };
    return (order[a.status] ?? 9) - (order[b.status] ?? 9) || a.name.localeCompare(b.name);
  });
  return NextResponse.json(agents);
}

export async function PATCH(req: NextRequest) {
  if (!(await getSessionFromRequest(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id, status } = await req.json();
  if (!id || !status) {
    return NextResponse.json({ error: "Missing id or status" }, { status: 400 });
  }

  const now = new Date().toISOString();
  updateDb((state) => {
    const agent = state.agents.find((a) => a.id === id);
    if (agent) {
      agent.status = status;
      agent.uptime_start = status === "running" ? now : null;
      agent.updated_at = now;
    }
    return state;
  });

  return NextResponse.json({ ok: true });
}
