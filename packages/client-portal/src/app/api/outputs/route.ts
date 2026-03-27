import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import { getSessionFromRequest } from "@/lib/auth";

export async function GET(req: NextRequest) {
  if (!(await getSessionFromRequest(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.toLowerCase();
  const type = url.searchParams.get("type");

  const db = readDb();
  let outputs = [...db.outputs];

  if (q) {
    outputs = outputs.filter(
      (o) => o.title.toLowerCase().includes(q) || o.content.toLowerCase().includes(q)
    );
  }
  if (type) {
    outputs = outputs.filter((o) => o.type === type);
  }

  outputs.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  return NextResponse.json(outputs.slice(0, 50));
}
