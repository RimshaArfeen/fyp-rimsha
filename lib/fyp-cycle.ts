// Shared (frontend-only) store so the Coordinator page and the Apply page can talk.
// It uses the browser's localStorage. Your backend friend replaces this later with real API calls.

export type Cycle = { name: string; deadline: string; phase: number };
export type Application = {
  id: number;
  name: string;
  role: "student" | "teacher";
  detail: string;
  date: string;
};

const CYCLE_KEY = "fyp-cycle";
const APPS_KEY = "fyp-applications";
const EMAIL_PREFIX = "fyp-applied-email:";

export function readCycle(): Cycle | null {
  try {
    const v = localStorage.getItem(CYCLE_KEY);
    return v ? (JSON.parse(v) as Cycle) : null;
  } catch {
    return null;
  }
}

export function writeCycle(cycle: Cycle | null) {
  try {
    if (cycle) localStorage.setItem(CYCLE_KEY, JSON.stringify(cycle));
    else localStorage.removeItem(CYCLE_KEY);
  } catch {}
}

export function readApplications(): Application[] {
  try {
    const v = localStorage.getItem(APPS_KEY);
    return v ? (JSON.parse(v) as Application[]) : [];
  } catch {
    return [];
  }
}

export function addApplication(app: Application) {
  try {
    localStorage.setItem(APPS_KEY, JSON.stringify([app, ...readApplications()]));
  } catch {}
}

export function clearApplications() {
  try {
    localStorage.removeItem(APPS_KEY);
    localStorage.removeItem("fyp-applied-student");
    localStorage.removeItem("fyp-applied-teacher");
    Object.keys(localStorage)
      .filter((k) => k.startsWith(EMAIL_PREFIX))
      .forEach((k) => localStorage.removeItem(k));
  } catch {}
}

// Old way: "has this browser applied?" (kept so other pages do not break)
export function markApplied(role: "student" | "teacher") {
  try {
    localStorage.setItem("fyp-applied-" + role, "1");
  } catch {}
}

export function hasApplied(role: "student" | "teacher"): boolean {
  try {
    return localStorage.getItem("fyp-applied-" + role) === "1";
  } catch {
    return false;
  }
}

// New way: "has THIS email applied?"
export function markAppliedEmail(email: string) {
  try {
    localStorage.setItem(EMAIL_PREFIX + email.trim().toLowerCase(), "1");
  } catch {}
}

export function hasAppliedEmail(email: string): boolean {
  try {
    return localStorage.getItem(EMAIL_PREFIX + email.trim().toLowerCase()) === "1";
  } catch {
    return false;
  }
}