"use client";

import { useState, useEffect, FormEvent } from "react";
import Nav from "@/components/Nav";
import type { Request, RequestStatus } from "@/lib/types";
import { formatRelativeTime } from "@/lib/utils";

const STATUS_CONFIG: Record<RequestStatus, { label: string; color: string; bg: string }> = {
  submitted: { label: "Queued", color: "#D4A853", bg: "rgba(212,168,83,0.1)" },
  in_progress: { label: "In progress", color: "#60A5FA", bg: "rgba(96,165,250,0.1)" },
  done: { label: "Done", color: "#4ADE80", bg: "rgba(74,222,128,0.1)" },
  cancelled: { label: "Cancelled", color: "#52525B", bg: "rgba(82,82,91,0.1)" },
};

export default function RequestsPage() {
  const [requests, setRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);
  const [requestText, setRequestText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [filter, setFilter] = useState<RequestStatus | "all">("all");

  useEffect(() => {
    fetch("/api/requests")
      .then((r) => r.json())
      .then((data) => {
        setRequests(data);
        setLoading(false);
      });
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!requestText.trim()) return;
    setSubmitting(true);

    const res = await fetch("/api/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: requestText.trim() }),
    });
    const newReq = await res.json();

    setRequests((prev) => [newReq, ...prev]);
    setRequestText("");
    setSubmitting(false);
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 3000);
  }

  const filtered = filter === "all" ? requests : requests.filter((r) => r.status === filter);

  return (
    <div className="min-h-screen" style={{ background: "#09090B" }}>
      <Nav />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-8">
          <h1
            className="text-3xl font-light mb-1"
            style={{ fontFamily: "var(--font-fraunces)", color: "#F4F0E8", letterSpacing: "-0.02em" }}
          >
            Requests
          </h1>
          <p className="text-sm" style={{ color: "#52525B" }}>
            Submit work in plain English. Your team will handle it.
          </p>
        </div>

        {/* Submit form */}
        <div className="rounded-2xl p-5 mb-8"
          style={{ background: "#111113", border: "1px solid #1E1E24" }}>
          <form onSubmit={handleSubmit}>
            <textarea
              value={requestText}
              onChange={(e) => setRequestText(e.target.value)}
              placeholder="What do you need done?&#10;&#10;Examples:&#10;• Write a proposal for the Apex Healthcare deal&#10;• Find me 10 warm leads in the fintech space&#10;• Create a monthly report for our investors"
              rows={5}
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
                  handleSubmit(e as unknown as FormEvent);
                }
              }}
            />
            <div className="flex items-center justify-between">
              <span className="text-xs" style={{ color: "#3A3A45" }}>⌘ + Enter to submit</span>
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
                  color: submitted ? "#4ADE80" : submitting || !requestText.trim() ? "#52525B" : "#09090B",
                  cursor: submitting || !requestText.trim() || submitted ? "default" : "pointer",
                }}
              >
                {submitted ? "✓ Queued" : submitting ? "Sending…" : "Submit request"}
              </button>
            </div>
          </form>
        </div>

        {/* Filter tabs */}
        <div className="flex items-center gap-2 mb-5 flex-wrap">
          {(["all", "submitted", "in_progress", "done"] as const).map((f) => (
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
              {f === "all" ? "All" : STATUS_CONFIG[f].label}
            </button>
          ))}
        </div>

        {/* Request list */}
        {loading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-20 rounded-xl animate-pulse"
                style={{ background: "#111113" }} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-sm" style={{ color: "#52525B" }}>
              {filter === "all" ? "No requests yet. Submit your first one above." : `No ${filter} requests.`}
            </p>
          </div>
        ) : (
          <div className="space-y-3 stagger-children">
            {filtered.map((req) => {
              const config = STATUS_CONFIG[req.status] ?? STATUS_CONFIG.submitted;
              return (
                <div key={req.id}
                  className="rounded-xl px-5 py-4 flex items-start gap-4"
                  style={{ background: "#111113", border: "1px solid #1E1E24" }}>
                  {/* Status indicator */}
                  <div className="flex-shrink-0 mt-0.5">
                    <div className="w-2 h-2 rounded-full mt-1.5"
                      style={{ background: config.color }} />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm mb-1" style={{ color: "#F4F0E8", lineHeight: "1.5" }}>
                      {req.content}
                    </p>
                    <div className="flex items-center gap-3 flex-wrap">
                      <span
                        className="text-xs px-2 py-0.5 rounded-full font-medium"
                        style={{ background: config.bg, color: config.color, fontFamily: "var(--font-jetbrains)" }}
                      >
                        {config.label}
                      </span>
                      {req.assigned_agent && (
                        <span className="text-xs" style={{ color: "#52525B" }}>
                          Assigned
                        </span>
                      )}
                      <span className="text-xs" style={{ color: "#3A3A45" }}>
                        {formatRelativeTime(req.created_at)}
                      </span>
                    </div>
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
