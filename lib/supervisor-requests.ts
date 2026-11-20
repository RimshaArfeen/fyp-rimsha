// Demo store for supervisor requests (browser localStorage).
// Used by: My Team (sends), Supervisor requests page (answers), Coordinator (sees all), Project page (badge).
// TODO (backend friend): replace with real API calls and Team.supervisorStatus.

export type SupStatus = "PENDING" | "ACCEPTED" | "DECLINED";
export type ReqStatus = SupStatus;

export type SupRequest = {
  teamId: string;
  teamName: string;
  project: string;
  description: string;
  lead: string;
  members: string[];
  supervisorId: string;
  supervisorName: string;
  status: SupStatus;
  reason?: string;
  sentAt?: number;
  date?: string;
};

type NewRequest = Omit<SupRequest, "status" | "reason" | "sentAt" | "date">;

// Shape used by the supervisor "Team requests" page
export type TeamRequest = {
  id: string;
  teamName: string;
  projectTitle: string;
  description: string;
  domain: string;
  skills: string[];
  lead: string;
  members: { name: string; role: string }[];
  message: string;
  date: string;
  status: SupStatus;
  reason?: string;
};

const KEY = "fyp-sup-req-v2";

function readAll(): SupRequest[] {
  try {
    const v = localStorage.getItem(KEY);
    const list = v ? JSON.parse(v) : [];
    return Array.isArray(list) ? (list as SupRequest[]) : [];
  } catch {
    return [];
  }
}

function writeAll(list: SupRequest[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {}
}

// ---- Team lead side ----
export function sendRequest(r: NewRequest) {
  const rest = readAll().filter((x) => x.teamId !== r.teamId); // one request per team
  const item: SupRequest = {
    ...r,
    status: "PENDING",
    sentAt: Date.now(),
    date: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
  };
  writeAll([item, ...rest]);
}

export function readRequestFor(teamId: string): SupRequest | null {
  return readAll().find((x) => x.teamId === teamId) ?? null;
}

// Project page: match by team ID first, then by team name
export function readRequestForTeam(teamId: string, teamName: string): SupRequest | null {
  const all = readAll();
  return all.find((x) => x.teamId === teamId) ?? all.find((x) => x.teamName === teamName) ?? null;
}

// ---- Coordinator side ----
export function readRequests(): SupRequest[] {
  return readAll();
}

export function setRequestStatus(teamId: string, status: SupStatus, reason?: string) {
  writeAll(readAll().map((x) => (x.teamId === teamId ? { ...x, status, reason: reason || undefined } : x)));
}

export function timeAgo(ts?: number): string {
  if (!ts) return "earlier";
  const mins = Math.floor((Date.now() - ts) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

// ---- Supervisor side ----
export function readTeamRequests(): TeamRequest[] {
  return readAll().map((x) => ({
    id: x.teamId,
    teamName: x.teamName,
    projectTitle: x.project || "Project not named yet",
    description: x.description || "No description added.",
    domain: "Not specified",
    skills: [],
    lead: x.lead,
    members: x.members.map((n) => ({ name: n, role: n === x.lead ? "Lead" : "Member" })),
    message: "Please supervise our team.",
    date: x.date ?? "",
    status: x.status,
    reason: x.reason,
  }));
}

export function decideRequest(teamId: string, status: "ACCEPTED" | "DECLINED", reason?: string): TeamRequest[] {
  setRequestStatus(teamId, status, reason);
  return readTeamRequests();
}