"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, ChevronRight, Rocket, Trash2 } from "lucide-react";
import Loader from "../../../components/Loader";
import { api } from "../../../lib/api-client";

type Phase = "APPLICATIONS" | "TEAM_FORMATION" | "SUPERVISOR_REVIEW" | "RUNNING";
type SupStatus = "NONE" | "PENDING" | "ACCEPTED" | "DECLINED";
type Data = {
  cycle: { name: string; phase: Phase; deadline: string } | null;
  applications: { id: string; status: "pending" | "approved" | "rejected"; name: string; email: string; role: string; detail: string }[];
  teams: { id: string; name: string; lead: string; size: number; projectId: string | null; project: string | null; status: SupStatus; supervisor: string | null; reason: string | null }[];
  supervisors: { id: string; name: string; slots: number; left: number }[];
  templates: { id: string; title: string; deadline: string }[];
};

const phases: { key: Phase; label: string }[] = [
  { key: "APPLICATIONS", label: "Applications" },
  { key: "TEAM_FORMATION", label: "Team formation" },
  { key: "SUPERVISOR_REVIEW", label: "Supervisor review" },
  { key: "RUNNING", label: "Projects running" },
];
const statusLabel: Record<SupStatus, string> = { NONE: "No supervisor", PENDING: "Pending", ACCEPTED: "Accepted", DECLINED: "Declined" };
const statusBadge: Record<SupStatus, string> = { NONE: "badge-pending", PENDING: "badge-pending", ACCEPTED: "badge-approved", DECLINED: "badge-revision" };

const input = "w-full px-4 py-2.5 border border-border rounded-lg bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring";
const primary = "px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50";
const outline = "px-4 py-2 rounded-lg border border-border text-sm hover:bg-accent disabled:opacity-50";

const date = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default function CoordinatorPage() {
  const [data, setData] = useState<Data | null>(null);
  const [tab, setTab] = useState<"applications" | "teams" | "templates">("applications");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [confirmAction, setConfirmAction] = useState<"" | "advance" | "end">("");
  const [name, setName] = useState(`FYP ${new Date().getFullYear()}`);
  const [deadline, setDeadline] = useState("");
  const [pick, setPick] = useState<Record<string, string>>({});
  const [tTitle, setTTitle] = useState("");
  const [tDeadline, setTDeadline] = useState("");

  const say = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3000);
  };

  const load = useCallback(async () => {
    try {
      setData(await api<Data>("/api/coordinator/overview"));
    } catch (e) {
      say(e instanceof Error ? e.message : "Could not load the dashboard");
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(() => { if (!document.hidden) load(); }, 30_000);
    return () => clearInterval(t);
  }, [load]);

  const run = async (url: string, method: string, body: unknown, ok: string) => {
    if (busy) return false;
    setBusy(true);
    try {
      await api(url, method, body);
      await load();
      say(ok);
      return true;
    } catch (e) {
      say(e instanceof Error ? e.message : "Something went wrong");
      return false;
    } finally {
      setBusy(false);
    }
  };

  // these two cannot be undone, so they need a second click
  const cycleAction = (action: "advance" | "end") => {
    if (confirmAction !== action) return setConfirmAction(action);
    setConfirmAction("");
    run("/api/coordinator/cycle", "PATCH", { action }, action === "end" ? "Cycle ended" : "Moved to the next phase");
  };

  const toast = notice && (
    <div role="status" className="pop fixed top-6 right-6 z-50 bg-primary text-primary-foreground px-5 py-3 rounded-xl shadow-lg text-sm">{notice}</div>
  );

  if (!data) return <>{toast}<Loader fullScreen message="Loading dashboard..." /></>;

  const { cycle, applications, teams, supervisors, templates } = data;

  if (!cycle)
    return (
      <section className="fade-up card-surface p-8 max-w-2xl flex flex-col gap-4">
        {toast}
        <h1 className="text-xl font-semibold flex items-center gap-2"><Rocket className="w-5 h-5" /> Start a new FYP cycle</h1>
        <label className="text-xs text-muted-foreground">Cycle name
          <input className={`${input} mt-1`} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="text-xs text-muted-foreground">Application deadline
          <input type="date" className={`${input} mt-1`} value={deadline} onChange={(e) => setDeadline(e.target.value)} />
        </label>
        <button disabled={busy} className={primary} onClick={() => run("/api/coordinator/cycle", "POST", { name, deadline }, "Cycle started")}>
          Start cycle
        </button>
      </section>
    );

  const current = phases.findIndex((p) => p.key === cycle.phase);
  const pending = applications.filter((a) => a.status === "pending").length;
  const stats = [
    { label: "Applications waiting", value: pending },
    { label: "Approved supervisors", value: supervisors.length },
    { label: "Teams", value: teams.length },
    { label: "Teams with supervisor", value: teams.filter((t) => t.status === "ACCEPTED").length },
  ];

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col gap-6">
      {toast}
      <section className="fade-up rounded-2xl p-8 text-primary-foreground flex justify-between gap-4 flex-wrap" style={{ background: "linear-gradient(135deg, var(--color-primary), var(--color-primary-hover))" }}>
        <div>
          <p className="text-sm opacity-80">Coordinator dashboard</p>
          <h1 className="text-3xl font-bold">{cycle.name}</h1>
          <p className="text-sm opacity-80">Application deadline: {date(cycle.deadline)}</p>
        </div>
        <button disabled={busy} onClick={() => cycleAction("end")} onBlur={() => setConfirmAction("")} className="self-center px-4 py-2 rounded-lg border border-white/30 text-sm">
          {confirmAction === "end" ? "Confirm end?" : "End cycle"}
        </button>
      </section>

      <section className="card-surface p-6 flex flex-col gap-4">
        <ol className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {phases.map((p, i) => (
            <li key={p.key} className={`rounded-xl border p-4 text-sm font-medium flex items-center gap-2 ${i === current ? "border-secondary bg-accent" : "border-border"}`}>
              {i < current ? <Check className="w-4 h-4" /> : <span>{i + 1}.</span>} {p.label}
            </li>
          ))}
        </ol>
        {current < phases.length - 1 && (
          <button disabled={busy} onClick={() => cycleAction("advance")} onBlur={() => setConfirmAction("")} className={`${primary} w-fit flex items-center gap-1`}>
            {confirmAction === "advance" ? "Click again to confirm" : `Start ${phases[current + 1].label}`} <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </section>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="card-surface p-5">
            <p className="text-3xl font-bold">{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <section className="card-surface p-6">
        <div className="flex flex-wrap bg-muted rounded-lg p-1 text-sm w-fit mb-5">
          {([["applications", "Applications"], ["teams", "Teams"], ["templates", "Milestone templates"]] as const).map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={`px-4 py-2 rounded-md ${tab === k ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>{l}</button>
          ))}
        </div>

        {tab === "applications" && (
          <ul className="divide-y divide-border">
            {applications.length === 0 && <li className="py-8 text-center text-sm text-muted-foreground">No applications yet.</li>}
            {applications.map((a) => (
              <li key={a.id} className="flex items-center gap-3 py-3 flex-wrap">
                <div className="flex-1 min-w-48">
                  <p className="font-medium">{a.name} <span className="text-xs text-muted-foreground">({a.role})</span></p>
                  <p className="text-sm text-muted-foreground">{a.email}{a.detail ? ` • ${a.detail}` : ""}</p>
                </div>
                {a.status === "pending" ? (
                  <>
                    <button disabled={busy} className={outline} onClick={() => run(`/api/coordinator/applications/${a.id}`, "PATCH", { decision: "rejected" }, `Rejected ${a.name}`)}>Reject</button>
                    <button disabled={busy} className={primary} onClick={() => run(`/api/coordinator/applications/${a.id}`, "PATCH", { decision: "approved" }, `Approved ${a.name}`)}>Approve</button>
                  </>
                ) : (
                  <span className={a.status === "approved" ? "badge-approved" : "badge-revision"}>{a.status}</span>
                )}
              </li>
            ))}
          </ul>
        )}

        {tab === "teams" && (
          <ul className="grid md:grid-cols-2 gap-4">
            {teams.length === 0 && <li className="text-sm text-muted-foreground">No teams yet.</li>}
            {teams.map((t) => (
              <li key={t.id} className="rounded-xl border border-border p-4 flex flex-col gap-2">
                <div className="flex justify-between gap-2">
                  <p className="font-semibold">{t.name}</p>
                  <span className={statusBadge[t.status]}>{statusLabel[t.status]}</span>
                </div>
                <p className="text-sm text-muted-foreground">{t.project ?? "No project yet"} • Lead: {t.lead} • {t.size} members</p>
                <p className="text-sm text-muted-foreground">Supervisor: {t.supervisor ?? "Not chosen"}{t.status === "DECLINED" && t.reason ? ` (declined: ${t.reason})` : ""}</p>
                {t.projectId && (
                  <div className="flex gap-2">
                    <select className={input} value={pick[t.id] ?? ""} onChange={(e) => setPick({ ...pick, [t.id]: e.target.value })}>
                      <option value="">{t.status === "ACCEPTED" ? "Change supervisor" : "Assign supervisor"}</option>
                      {supervisors.map((s) => (
                        <option key={s.id} value={s.id} disabled={s.left === 0}>{s.name} · {s.left} of {s.slots} free</option>
                      ))}
                    </select>
                    <button disabled={busy || !pick[t.id]} className={primary} onClick={() => run(`/api/coordinator/projects/${t.projectId}/assign`, "POST", { supervisorId: pick[t.id] }, "Supervisor assigned")}>Assign</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        {tab === "templates" && (
          <div className="flex flex-col gap-4">
            <div className="flex gap-2 flex-wrap">
              <input className={`${input} flex-1 min-w-48`} placeholder="Milestone title" value={tTitle} onChange={(e) => setTTitle(e.target.value)} />
              <input type="date" aria-label="Deadline" className={`${input} w-auto!`} value={tDeadline} onChange={(e) => setTDeadline(e.target.value)} />
              <button disabled={busy} className={primary} onClick={async () => {
                if (await run("/api/coordinator/milestone-templates", "POST", { title: tTitle, deadline: tDeadline }, "Template added")) {
                  setTTitle("");
                  setTDeadline("");
                }
              }}>Add</button>
            </div>
            <ul className="divide-y divide-border">
              {templates.map((t) => (
                <li key={t.id} className="flex items-center justify-between py-3 gap-3">
                  <span className="text-sm">{t.title} <span className="text-muted-foreground">• due {date(t.deadline)}</span></span>
                  <button disabled={busy} aria-label={`Delete ${t.title}`} onClick={() => run(`/api/coordinator/milestone-templates/${t.id}`, "DELETE", undefined, "Template deleted")}><Trash2 className="w-4 h-4" /></button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
