import { NextRequest, NextResponse } from "next/server";
import { readDb, updateDb } from "@/lib/db";
import { getSessionFromRequest } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!(await getSessionFromRequest(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { action } = await req.json();
  if (action !== "approve" && action !== "reject") {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const db = readDb();
  const output = db.outputs.find((o) => o.id === params.id);
  if (!output) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  updateDb((state) => {
    const o = state.outputs.find((x) => x.id === params.id);
    if (o) o.approval_status = action === "approve" ? "approved" : "rejected";
    return state;
  });

  return NextResponse.json({ ok: true });
}
