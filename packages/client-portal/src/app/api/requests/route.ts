import { NextRequest, NextResponse } from "next/server";
import { readDb, updateDb } from "@/lib/db";
import { getSessionFromRequest } from "@/lib/auth";
import { generateId } from "@/lib/utils";
import type { Request } from "@/lib/types";

export async function GET(req: NextRequest) {
  if (!(await getSessionFromRequest(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = readDb();
  const sorted = [...db.requests].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  return NextResponse.json(sorted.slice(0, 50));
}

export async function POST(req: NextRequest) {
  if (!(await getSessionFromRequest(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { content } = await req.json();
  if (!content?.trim()) {
    return NextResponse.json({ error: "Request content is required" }, { status: 400 });
  }

  const now = new Date().toISOString();
  const newRequest: Request = {
    id: generateId(),
    content: content.trim(),
    status: "submitted",
    assigned_agent: null,
    created_at: now,
    updated_at: now,
  };

  updateDb((state) => {
    state.requests.unshift(newRequest);
    return state;
  });

  return NextResponse.json(newRequest, { status: 201 });
}
