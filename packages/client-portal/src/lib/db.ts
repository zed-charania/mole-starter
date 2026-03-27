/**
 * Simple JSON file store for single-tenant Mac Mini deployment.
 * No native dependencies — works with any Node version.
 */
import fs from "fs";
import path from "path";
import type { Agent, Request, Output } from "./types";

const DATA_DIR = process.env.DATA_DIR ?? path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "portal.json");

export interface DbState {
  agents: Agent[];
  requests: Request[];
  outputs: Output[];
}

let _cache: DbState | null = null;

function ensureDir(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export function readDb(): DbState {
  if (_cache) return _cache;

  ensureDir();

  if (!fs.existsSync(DB_FILE)) {
    const initial = createSeedData();
    writeDb(initial);
    return initial;
  }

  try {
    const raw = fs.readFileSync(DB_FILE, "utf-8");
    _cache = JSON.parse(raw) as DbState;
    return _cache;
  } catch {
    const initial = createSeedData();
    writeDb(initial);
    return initial;
  }
}

export function writeDb(state: DbState): void {
  ensureDir();
  fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), "utf-8");
  _cache = state;
}

export function updateDb(updater: (state: DbState) => DbState): DbState {
  const current = readDb();
  const next = updater(structuredClone(current));
  writeDb(next);
  return next;
}

function createSeedData(): DbState {
  const now = new Date().toISOString();
  const yesterday = new Date(Date.now() - 86400000).toISOString();
  const twoHoursAgo = new Date(Date.now() - 7200000).toISOString();

  const agents: Agent[] = [
    {
      id: "agent-email",
      name: "Email Monitor",
      role: "Watches your inbox, drafts replies to important emails",
      status: "running",
      last_output: "Drafted reply to Sarah Chen re: Q2 contract renewal",
      uptime_start: yesterday,
      updated_at: now,
    },
    {
      id: "agent-social",
      name: "Content Writer",
      role: "Creates LinkedIn posts and social content",
      status: "idle",
      last_output: "Wrote 3 LinkedIn posts for this week",
      uptime_start: twoHoursAgo,
      updated_at: now,
    },
    {
      id: "agent-research",
      name: "Market Researcher",
      role: "Tracks competitors and market signals daily",
      status: "running",
      last_output: "Competitor pricing report: Acme raised prices 12%",
      uptime_start: yesterday,
      updated_at: now,
    },
    {
      id: "agent-crm",
      name: "CRM Updater",
      role: "Keeps your CRM clean and up to date",
      status: "stopped",
      last_output: null,
      uptime_start: null,
      updated_at: now,
    },
  ];

  const requests: Request[] = [
    {
      id: "req-1",
      content: "Write a follow-up email to the 5 leads from last week's conference",
      status: "done",
      assigned_agent: "agent-email",
      created_at: new Date(Date.now() - 172800000).toISOString(),
      updated_at: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      id: "req-2",
      content: "Create a competitive analysis of our top 3 competitors for the board meeting",
      status: "in_progress",
      assigned_agent: "agent-research",
      created_at: new Date(Date.now() - 3600000).toISOString(),
      updated_at: new Date(Date.now() - 1800000).toISOString(),
    },
    {
      id: "req-3",
      content: "Draft a LinkedIn post announcing our new product feature",
      status: "submitted",
      assigned_agent: null,
      created_at: new Date(Date.now() - 1800000).toISOString(),
      updated_at: new Date(Date.now() - 1800000).toISOString(),
    },
  ];

  const outputs: Output[] = [
    {
      id: "out-1",
      agent_id: "agent-email",
      agent_name: "Email Monitor",
      type: "email_draft",
      title: "Draft: Reply to Sarah Chen — Q2 Contract Renewal",
      content: `Hi Sarah,\n\nThank you for reaching out about the Q2 contract renewal. I've reviewed the terms and I'm happy to proceed with the updated pricing structure you proposed.\n\nCould we schedule a 30-minute call this week to finalize the details? I'm available Tuesday or Wednesday afternoon.\n\nLooking forward to continuing our partnership.\n\nBest,\n[Your name]`,
      needs_approval: 1,
      approval_status: "pending",
      created_at: new Date(Date.now() - 1800000).toISOString(),
    },
    {
      id: "out-2",
      agent_id: "agent-research",
      agent_name: "Market Researcher",
      type: "report",
      title: "Competitor Pricing Update — March 2026",
      content: `Summary: Acme Corp raised their starter plan from $49/mo to $55/mo (+12%). Zenith remains flat. NovaFlow launched a new enterprise tier at $299/mo.\n\nAction items:\n- Consider messaging around our price stability\n- NovaFlow's enterprise tier targets >50 seat companies — not our market\n- Acme's increase creates a window to capture their churning SMB customers`,
      needs_approval: 0,
      approval_status: null,
      created_at: new Date(Date.now() - 7200000).toISOString(),
    },
    {
      id: "out-3",
      agent_id: "agent-social",
      agent_name: "Content Writer",
      type: "content",
      title: "LinkedIn Post — Product Feature Announcement",
      content: `We just shipped something our customers have been asking for since day one.\n\nAutomatic CRM sync — every call, email, and meeting now updates your pipeline without you lifting a finger.\n\nWe built this because founders should be selling, not doing data entry.\n\nLink in bio to try it free for 14 days.`,
      needs_approval: 1,
      approval_status: "pending",
      created_at: new Date(Date.now() - 900000).toISOString(),
    },
    {
      id: "out-4",
      agent_id: "agent-email",
      agent_name: "Email Monitor",
      type: "brief",
      title: "Morning Email Brief — 8 items flagged",
      content: `High priority (2):\n- David Park: Follow-up on proposal (3 days overdue)\n- Investor update request from Marcus (deadline Friday)\n\nMedium priority (3):\n- Partnership inquiry from Horizon Labs\n- Press request from TechCrunch writer\n- Customer escalation from Acme account\n\nFYI (3):\n- Newsletter signup spike (+47 this week)\n- App Store review response needed\n- Webinar registration confirmation`,
      needs_approval: 0,
      approval_status: null,
      created_at: new Date(Date.now() - 28800000).toISOString(),
    },
  ];

  return { agents, requests, outputs };
}
