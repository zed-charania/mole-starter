"use client";

import { useState, useEffect, FormEvent, useRef } from "react";
import Link from "next/link";
import Nav from "@/components/Nav";
import StatusBadge from "@/components/StatusBadge";
import type { Agent, Request, Output, OutputType } from "@/lib/types";
import { formatRelativeTime, formatUptime } from "@/lib/utils";

const OUTPUT_TYPE_LABELS: Record<OutputType, string> = {
  brief: "Brief",
  email_draft: "Email Draft",
  report: "Report",
  alert: "Alert",
  content: "Content",
};

interface Props {
  initialAgents: Agent[];
  recentRequests: Request[];
  recentOutputs: Output[];
  pendingApprovals: number;
}

const REQUEST_STATUS_CONFIG = {
  submitted: { label: "Queued", color: "#D4A853" },
  in_progress: { label: "In progress", color: "#60A5FA" },
  done: { label: "Done", color: "#4ADE80" },
  cancelled: { label: "Cancelled", color: "#52525B" },
};

export default function DashboardClient({
  initialAgents,
  recentRequests,
  recentOutputs,
  pendingApprovals: initialPendingApprovals,
}: Props) {
  const [agents, setAgents] = useState<Agent[]>(initialAgents);
  const [pendingApprovals, setPendingApprovals] = useState(initialPendingApprovals);
  const [requestText, setRequestText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // SSE for real-time agent status
  useEffect(() => {
    const es = new EventSource("/api/status-stream");
    es.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        if (data.agents) setAgents(data.agents);
        if (typeof data.pendingApprovals === "number") setPendingApprovals(data.pendingApprovals);
      } catch {
        // ignore parse errors
      }
    };
    return () => es.close();
  }, []);

  const runningCount = agents.filter((a) => a.status === "running").length;

  async function handleSubmitRequest(e: FormEvent) {
    e.preventDefault();
    if (!requestText.trim()) return;
    setSubmitting(true);

    await fetch("/api/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: requestText.trim() }),
    });

    setRequestText("");
    setSubmitting(false);
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 3000);
  }

  return (
    <div className="min-h-screen" style={{ background: "#09090B" }}>
      <Nav pendingApprovals={pendingApprovals} />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {/* Header */}
        <div className="mb-8 stagger-children">
          <h1
            className="text-3xl sm:text-4xl font-light mb-1"
            style={{ fontFamily: "var(--font-fraunces)", color: "#F4F0E8", letterSpacing: "-0.02em" }}
          >
            Good morning.
          </h1>
          <p className="text-sm" style={{ color: "#52525B" }}>
            {runningCount} of {agents.length} agents active
            {pendingApprovals > 0 && (
              <> &middot; <Link href="/approvals"
                className="transition-colors"
                style={{ color: "#D4A853" }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "#E8C06A")}
                onMouseLeave={(e) => (e.currentTarget.style.color = "#D4A853")}
              >{pendingApprovals} awaiting your approval</Link></>
            )}
          </p>
        </div>

        {/* Agent Status Grid */}
        <section className="mb-8">
          <h2 className="text-xs font-medium uppercase tracking-widest mb-4"
            style={{ color: "#52525B", letterSpacing: "0.1em" }}>
            Your Team
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 stagger-children">
            {agents.map((agent) => (
              <AgentCard key={agent.id} agent={agent} />
            ))}
          </div>
        </section>

        {/* Two-column: Request + Recent */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Request box */}
          <div className="lg:col-span-3">
            <h2 className="text-xs font-medium uppercase tracking-widest mb-4"
              style={{ color: "#52525B", letterSpacing: "0.1em" }}>
              New Request
            </h2>
            <div
              className="rounded-2xl p-5"
              style={{ background: "#111113", border: "1px solid #1E1E24" }}
            >
              <form onSubmit={handleSubmitRequest}>
                <textarea
                  ref={textareaRef}
                  value={requestText}
                  onChange={(e) => setRequestText(e.target.value)}
                  placeholder="Ask your team anything in plain English…&#10;&#10;e.g. Draft follow-up emails to our 5 hottest leads"
                  rows={4}
                  className="w-full rounded-xl px-4 py-3 text-sm transition-colors mb-3"
                  style={{
                    background: "#18181C",
                    border: "1px solid #2A2A32",
                    color: "#F4F0E8",
                    outline: "none",
                    fontFamily: "var(--font-outfit)",
                    lineHeight: "1.6",
                  }}
                  onFocus={(e) => (e.target.style.borderColor = "#D4A853")}
                  onBlur={(e) => (e.target.style.borderColor = "#2A2A32")}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                      handleSubmitRequest(e as unknown as FormEvent);
                    }
                  }}
                />
                <div className="flex items-center justify-between">
                  <span className="text-xs" style={{ color: "#3A3A45" }}>
                    ⌘ + Enter to submit
                  </span>
                  <button
                    type="submit"
                    disabled={submitting || !requestText.trim() || submitted}
                    className="px-5 py-2 rounded-lg text-sm font-medium transition-all"
                    style={{
                      background: submitted
                        ? "#1A2E1A"
                        : submitting || !requestText.trim()
                        ? "#1E1E24"
                        : "linear-gradient(135deg, #D4A853 0%, #A07838 100%)",
                      color: submitted
                        ? "#4ADE80"
                        : submitting || !requestText.trim()
                        ? "#52525B"
                        : "#09090B",
                      cursor: submitting || !requestText.trim() || submitted ? "default" : "pointer",
                    }}
                  >
                    {submitted ? "✓ Queued" : submitting ? "Sending…" : "Send request"}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Recent requests */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xs font-medium uppercase tracking-widest"
                style={{ color: "#52525B", letterSpacing: "0.1em" }}>
                Recent Requests
              </h2>
              <Link href="/requests"
                className="text-xs transition-colors"
                style={{ color: "#52525B" }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "#D4A853")}
                onMouseLeave={(e) => (e.currentTarget.style.color = "#52525B")}
              >
                View all →
              </Link>
            </div>
            <div className="space-y-2">
              {recentRequests.length === 0 ? (
                <p className="text-sm" style={{ color: "#52525B" }}>No requests yet.</p>
              ) : (
                recentRequests.map((req) => {
                  const statusConfig = REQUEST_STATUS_CONFIG[req.status] ?? REQUEST_STATUS_CONFIG.submitted;
                  return (
                    <div key={req.id} className="rounded-xl px-4 py-3"
                      style={{ background: "#111113", border: "1px solid #1E1E24" }}>
                      <p className="text-sm mb-1.5 line-clamp-2" style={{ color: "#C4C0B8" }}>
                        {req.content}
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium" style={{ color: statusConfig.color, fontFamily: "var(--font-jetbrains)" }}>
                          {statusConfig.label}
                        </span>
                        <span className="text-xs" style={{ color: "#3A3A45" }}>
                          {formatRelativeTime(req.created_at)}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Recent Outputs */}
        {recentOutputs.length > 0 && (
          <section className="mt-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xs font-medium uppercase tracking-widest"
                style={{ color: "#52525B", letterSpacing: "0.1em" }}>
                Latest Outputs
              </h2>
              <Link href="/outputs"
                className="text-xs transition-colors"
                style={{ color: "#52525B" }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "#D4A853")}
                onMouseLeave={(e) => (e.currentTarget.style.color = "#52525B")}
              >
                View all →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 stagger-children">
              {recentOutputs.map((output) => (
                <div key={output.id} className="rounded-xl p-4"
                  style={{ background: "#111113", border: "1px solid #1E1E24" }}>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="text-xs px-2 py-0.5 rounded-full"
                      style={{ background: "#1E1E24", color: "#A1A1AB", fontFamily: "var(--font-jetbrains)" }}>
                      {OUTPUT_TYPE_LABELS[output.type] ?? output.type}
                    </span>
                    {output.needs_approval && output.approval_status === "pending" && (
                      <Link href="/approvals"
                        className="text-xs px-2 py-0.5 rounded-full transition-colors"
                        style={{ background: "rgba(212,168,83,0.12)", color: "#D4A853" }}>
                        Review
                      </Link>
                    )}
                  </div>
                  <p className="text-sm font-medium mb-1 line-clamp-2" style={{ color: "#F4F0E8" }}>
                    {output.title}
                  </p>
                  <p className="text-xs" style={{ color: "#52525B" }}>
                    {output.agent_name} · {formatRelativeTime(output.created_at)}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function AgentCard({ agent }: { agent: Agent }) {
  return (
    <div
      className="rounded-xl p-4 transition-colors group"
      style={{
        background: "#111113",
        border: `1px solid ${agent.status === "running" ? "rgba(74,222,128,0.15)" : "#1E1E24"}`,
      }}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium mb-0.5 truncate" style={{ color: "#F4F0E8" }}>
            {agent.name}
          </p>
          <p className="text-xs line-clamp-1" style={{ color: "#52525B" }}>
            {agent.role}
          </p>
        </div>
        <StatusBadge status={agent.status} />
      </div>

      {agent.last_output && (
        <p className="text-xs line-clamp-2 mb-2" style={{ color: "#71717A" }}>
          {agent.last_output}
        </p>
      )}

      <div className="flex items-center gap-3 pt-2" style={{ borderTop: "1px solid #1E1E24" }}>
        {agent.status === "running" && agent.uptime_start && (
          <span className="text-xs" style={{ color: "#3A3A45", fontFamily: "var(--font-jetbrains)" }}>
            up {formatUptime(agent.uptime_start)}
          </span>
        )}
        {agent.status === "stopped" && (
          <span className="text-xs" style={{ color: "#3A3A45" }}>Not running</span>
        )}
        {agent.status === "idle" && (
          <span className="text-xs" style={{ color: "#3A3A45" }}>Waiting for work</span>
        )}
        {agent.status === "error" && (
          <span className="text-xs" style={{ color: "#EF4444" }}>Needs attention</span>
        )}
      </div>
    </div>
  );
}
