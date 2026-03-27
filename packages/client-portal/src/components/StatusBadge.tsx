import type { AgentStatus } from "@/lib/types";

const STATUS_CONFIG: Record<AgentStatus, { label: string; color: string; dot: string }> = {
  running: { label: "Running", color: "#4ADE80", dot: "#4ADE80" },
  idle: { label: "Idle", color: "#71717A", dot: "#71717A" },
  stopped: { label: "Stopped", color: "#F97316", dot: "#F97316" },
  error: { label: "Error", color: "#EF4444", dot: "#EF4444" },
};

export default function StatusBadge({ status }: { status: AgentStatus }) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.idle;
  return (
    <div className="flex items-center gap-1.5">
      <span
        className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${status === "running" ? "status-dot-running" : ""}`}
        style={{ background: config.dot }}
      />
      <span className="text-xs font-medium" style={{ color: config.color, fontFamily: "var(--font-jetbrains)" }}>
        {config.label}
      </span>
    </div>
  );
}
