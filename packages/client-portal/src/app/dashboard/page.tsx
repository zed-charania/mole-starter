import { readDb } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import DashboardClient from "./DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const authed = await getSession();
  if (!authed) redirect("/login");

  const db = readDb();

  const agents = [...db.agents].sort((a, b) => {
    const order = { running: 0, idle: 1, error: 2, stopped: 3 };
    return (order[a.status] ?? 9) - (order[b.status] ?? 9) || a.name.localeCompare(b.name);
  });

  const recentRequests = [...db.requests]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 5);

  const pendingApprovals = db.outputs.filter(
    (o) => o.needs_approval && o.approval_status === "pending"
  ).length;

  const recentOutputs = [...db.outputs]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 3);

  return (
    <DashboardClient
      initialAgents={agents}
      recentRequests={recentRequests}
      recentOutputs={recentOutputs}
      pendingApprovals={pendingApprovals}
    />
  );
}
