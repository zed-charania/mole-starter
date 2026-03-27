export type AgentStatus = "running" | "stopped" | "error" | "idle";
export type RequestStatus = "submitted" | "in_progress" | "done" | "cancelled";
export type OutputType = "brief" | "email_draft" | "report" | "alert" | "content";
export type ApprovalStatus = "pending" | "approved" | "rejected";

export interface Agent {
  id: string;
  name: string;
  role: string;
  status: AgentStatus;
  last_output: string | null;
  uptime_start: string | null;
  updated_at: string;
}

export interface Request {
  id: string;
  content: string;
  status: RequestStatus;
  assigned_agent: string | null;
  created_at: string;
  updated_at: string;
}

export interface Output {
  id: string;
  agent_id: string;
  agent_name: string;
  type: OutputType;
  title: string;
  content: string;
  needs_approval: number;
  approval_status: ApprovalStatus | null;
  created_at: string;
}
