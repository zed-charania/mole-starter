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

const APPROVAL_CONFIG = {
  pending: { label: "Needs review", color: "#D4A853", bg: "rgba(212,168,83,0.1)" },
  approved: { label: "Approved", color: "#4ADE80", bg: "rgba(74,222,128,0.1)" },
  rejected: { label: "Rejected", color: "#71717A", bg: "rgba(113,113,122,0.1)" },
};

export default function OutputsPage() {
  const [outputs, setOutputs] = useState<Output[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<OutputType | "all">("all");
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams();
    if (search) params.set("q", search);
    if (typeFilter !== "all") params.set("type", typeFilter);

    fetch(`/api/outputs?${params}`)
      .then((r) => r.json())
      .then((data) => {
        setOutputs(data);
        setLoading(false);
      });
  }, [search, typeFilter]);

  return (
    <div className="min-h-screen" style={{ background: "#09090B" }}>
      <Nav />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-8">
          <h1
            className="text-3xl font-light mb-1"
            style={{ fontFamily: "var(--font-fraunces)", color: "#F4F0E8", letterSpacing: "-0.02em" }}
          >
            Outputs
          </h1>
          <p className="text-sm" style={{ color: "#52525B" }}>
            Everything your agents have produced.
          </p>
        </div>

        {/* Search + filter */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" style={{ color: "#52525B" }}>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search outputs…"
              className="w-full pl-9 pr-4 py-2.5 rounded-xl text-sm"
              style={{
                background: "#111113",
                border: "1px solid #2A2A32",
                color: "#F4F0E8",
                outline: "none",
                fontFamily: "var(--font-outfit)",
              }}
              onFocus={(e) => (e.target.style.borderColor = "#D4A853")}
              onBlur={(e) => (e.target.style.borderColor = "#2A2A32")}
            />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {(["all", "brief", "email_draft", "report", "content"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className="px-3 py-1.5 rounded-lg text-xs transition-colors"
                style={{
                  background: typeFilter === t ? "#18181C" : "transparent",
                  color: typeFilter === t ? "#F4F0E8" : "#52525B",
                  border: `1px solid ${typeFilter === t ? "#2A2A32" : "transparent"}`,
                }}
              >
                {t === "all" ? "All" : TYPE_CONFIG[t].label}
              </button>
            ))}
          </div>
        </div>

        {/* Outputs list */}
        {loading ? (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-28 rounded-xl animate-pulse"
                style={{ background: "#111113" }} />
            ))}
          </div>
        ) : outputs.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-sm" style={{ color: "#52525B" }}>No outputs found.</p>
          </div>
        ) : (
          <div className="space-y-3 stagger-children">
            {outputs.map((output) => {
              const typeConfig = TYPE_CONFIG[output.type] ?? { label: output.type, color: "#A1A1AB" };
              const isExpanded = expanded === output.id;
              return (
                <div key={output.id}
                  className="rounded-xl overflow-hidden"
                  style={{ background: "#111113", border: "1px solid #1E1E24" }}>
                  <button
                    className="w-full text-left px-5 py-4 flex items-start gap-4"
                    onClick={() => setExpanded(isExpanded ? null : output.id)}
                  >
                    {/* Type badge */}
                    <div className="flex-shrink-0 mt-0.5">
                      <span
                        className="text-xs px-2 py-0.5 rounded-full"
                        style={{
                          background: "#1E1E24",
                          color: typeConfig.color,
                          fontFamily: "var(--font-jetbrains)",
                        }}
                      >
                        {typeConfig.label}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium mb-1 text-left" style={{ color: "#F4F0E8" }}>
                        {output.title}
                      </p>
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="text-xs" style={{ color: "#52525B" }}>{output.agent_name}</span>
                        <span className="text-xs" style={{ color: "#3A3A45" }}>
                          {formatRelativeTime(output.created_at)}
                        </span>
                        {output.needs_approval && output.approval_status && (
                          <span
                            className="text-xs px-2 py-0.5 rounded-full"
                            style={{
                              background: APPROVAL_CONFIG[output.approval_status].bg,
                              color: APPROVAL_CONFIG[output.approval_status].color,
                            }}
                          >
                            {APPROVAL_CONFIG[output.approval_status].label}
                          </span>
                        )}
                      </div>
                    </div>

                    <span style={{ color: "#52525B", fontSize: "12px", flexShrink: 0, marginTop: "2px" }}>
                      {isExpanded ? "▲" : "▼"}
                    </span>
                  </button>

                  {isExpanded && (
                    <div className="px-5 pb-5 pt-0"
                      style={{ borderTop: "1px solid #1E1E24" }}>
                      <pre
                        className="text-sm mt-4 whitespace-pre-wrap"
                        style={{
                          color: "#C4C0B8",
                          fontFamily: "var(--font-outfit)",
                          lineHeight: "1.7",
                        }}
                      >
                        {output.content}
                      </pre>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
