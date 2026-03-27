"use client";

import { useState, useEffect } from "react";
import Nav from "@/components/Nav";
import type { Output, OutputType } from "@/lib/types";
import { formatRelativeTime } from "@/lib/utils";

const TYPE_CONFIG: Record<OutputType, { label: string; color: string }> = {
  brief: { label: "Brief", color: "#A1A1AB" },
  email_draft: { label: "Email Draft", color: "#60A5FA" },
  report: { label: "Report", color: "#A78BFA" },
  alert: { label: "Alert", color: "#F97316" },
  content: { label: "Content", color: "#34D399" },
};

export default function ApprovalsPage() {
  const [outputs, setOutputs] = useState<Output[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"pending" | "all">("pending");
  const [acting, setActing] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/outputs")
      .then((r) => r.json())
      .then((data: Output[]) => {
        setOutputs(data.filter((o) => o.needs_approval));
        setLoading(false);
      });
  }, []);

  async function handleAction(id: string, action: "approve" | "reject") {
    setActing(id);
    await fetch(`/api/outputs/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    setOutputs((prev) =>
      prev.map((o) =>
        o.id === id ? { ...o, approval_status: action === "approve" ? "approved" : "rejected" } : o
      )
    );
    setActing(null);
  }

  const filtered = filter === "pending"
    ? outputs.filter((o) => o.approval_status === "pending")
    : outputs;

  const pendingCount = outputs.filter((o) => o.approval_status === "pending").length;

  return (
    <div className="min-h-screen" style={{ background: "#09090B" }}>
      <Nav pendingApprovals={pendingCount} />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-8">
          <h1
            className="text-3xl font-light mb-1"
            style={{ fontFamily: "var(--font-fraunces)", color: "#F4F0E8", letterSpacing: "-0.02em" }}
          >
            Approvals
          </h1>
          <p className="text-sm" style={{ color: "#52525B" }}>
            {pendingCount > 0
              ? `${pendingCount} item${pendingCount !== 1 ? "s" : ""} waiting for your sign-off`
              : "You're all caught up."}
          </p>
        </div>

        {/* Filter */}
        <div className="flex items-center gap-2 mb-6">
          {(["pending", "all"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className="px-3 py-1.5 rounded-lg text-xs transition-colors"
              style={{
                background: filter === f ? "#18181C" : "transparent",
                color: filter === f ? "#F4F0E8" : "#52525B",
                border: `1px solid ${filter === f ? "#2A2A32" : "transparent"}`,
              }}
            >
              {f === "pending" ? `Pending${pendingCount > 0 ? ` (${pendingCount})` : ""}` : "All"}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-4">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="h-48 rounded-2xl animate-pulse"
                style={{ background: "#111113" }} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4"
              style={{ background: "#111113", border: "1px solid #1E1E24" }}>
              <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"
                style={{ color: "#4ADE80" }}>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-sm" style={{ color: "#52525B" }}>
              {filter === "pending" ? "Nothing needs your attention right now." : "No items to review."}
            </p>
          </div>
        ) : (
          <div className="space-y-4 stagger-children">
            {filtered.map((output) => {
              const typeConfig = TYPE_CONFIG[output.type] ?? { label: output.type, color: "#A1A1AB" };
              const isPending = output.approval_status === "pending";
              const isActing = acting === output.id;

              return (
                <div key={output.id}
                  className="rounded-2xl overflow-hidden"
                  style={{
                    background: "#111113",
                    border: `1px solid ${isPending ? "rgba(212,168,83,0.2)" : "#1E1E24"}`,
                  }}>
                  {/* Header */}
                  <div className="px-5 pt-5 pb-4 flex items-start gap-3"
                    style={{ borderBottom: "1px solid #1E1E24" }}>
                    <span
                      className="text-xs px-2 py-0.5 rounded-full flex-shrink-0 mt-0.5"
                      style={{
                        background: "#1E1E24",
                        color: typeConfig.color,
                        fontFamily: "var(--font-jetbrains)",
                      }}
                    >
                      {typeConfig.label}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium mb-1" style={{ color: "#F4F0E8" }}>
                        {output.title}
                      </p>
                      <p className="text-xs" style={{ color: "#52525B" }}>
                        {output.agent_name} · {formatRelativeTime(output.created_at)}
                      </p>
                    </div>
                    {!isPending && (
                      <span
                        className="text-xs px-2 py-0.5 rounded-full flex-shrink-0"
                        style={{
                          background: output.approval_status === "approved"
                            ? "rgba(74,222,128,0.1)"
                            : "rgba(82,82,91,0.1)",
                          color: output.approval_status === "approved" ? "#4ADE80" : "#71717A",
                        }}
                      >
                        {output.approval_status === "approved" ? "Approved" : "Rejected"}
                      </span>
                    )}
                  </div>

                  {/* Content preview */}
                  <div className="px-5 py-4">
                    <pre
                      className="text-sm whitespace-pre-wrap mb-4"
                      style={{
                        color: "#C4C0B8",
                        fontFamily: "var(--font-outfit)",
                        lineHeight: "1.7",
                        maxHeight: "200px",
                        overflow: "auto",
                      }}
                    >
                      {output.content}
                    </pre>

                    {/* Actions */}
                    {isPending && (
                      <div className="flex items-center gap-3 pt-3"
                        style={{ borderTop: "1px solid #1E1E24" }}>
                        <button
                          onClick={() => handleAction(output.id, "approve")}
                          disabled={isActing}
                          className="px-5 py-2 rounded-lg text-sm font-medium transition-all"
                          style={{
                            background: isActing ? "#1E1E24" : "linear-gradient(135deg, #4ADE80 0%, #16A34A 100%)",
                            color: isActing ? "#52525B" : "#09090B",
                            cursor: isActing ? "default" : "pointer",
                          }}
                        >
                          {isActing ? "…" : "✓ Approve"}
                        </button>
                        <button
                          onClick={() => handleAction(output.id, "reject")}
                          disabled={isActing}
                          className="px-5 py-2 rounded-lg text-sm transition-all"
                          style={{
                            background: "#1E1E24",
                            color: isActing ? "#3A3A45" : "#71717A",
                            border: "1px solid #2A2A32",
                            cursor: isActing ? "default" : "pointer",
                          }}
                        >
                          Reject
                        </button>
                        <span className="text-xs ml-auto" style={{ color: "#3A3A45" }}>
                          Your approval sends this immediately
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
