"use client";

import { useCallback, useEffect, useState } from "react";
import Loader from "../../../../components/Loader";
import { api } from "../../../../lib/api-client";

type AppStatus = "pending" | "approved" | "rejected";
type UserRow = {
  id: string;
  name: string;
  email: string;
  role: "student" | "teacher";
  isActive: boolean;
  idNumber: string | null;
  applicationId: string | null;
  applicationStatus: AppStatus | null;
};
type Unteamed = {
  students: { id: string; name: string; email: string; registrationNumber: string | null; skills: string[] }[];
  teams: { id: string; name: string; seats: number }[];
};

const input = "w-full px-4 py-2.5 border border-border rounded-lg bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring";
const primary = "px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50";
const outline = "px-3 py-1.5 rounded-lg border border-border text-sm hover:bg-accent disabled:opacity-50";

export default function UsersPage() {
  const [tab, setTab] = useState<"users" | "unteamed">("users");
  const [users, setUsers] = useState<UserRow[] | null>(null);
  const [unteamed, setUnteamed] = useState<Unteamed | null>(null);
  const [q, setQ] = useState("");
  const [role, setRole] = useState<"" | "student" | "teacher">("");
  const [pick, setPick] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [temp, setTemp] = useState<{ name: string; password: string } | null>(null);

  const say = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3000);
  };

  const loadUsers = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (role) params.set("role", role);
      const r = await api<{ users: UserRow[] }>(`/api/coordinator/users?${params.toString()}`);
      setUsers(r.users);
    } catch (e) {
      say(e instanceof Error ? e.message : "Could not load users");
    }
  }, [q, role]);

  const loadUnteamed = useCallback(async () => {
    try {
      setUnteamed(await api<Unteamed>("/api/coordinator/unteamed"));
    } catch (e) {
      say(e instanceof Error ? e.message : "Could not load students");
    }
  }, []);

  // search box: wait 300 ms after typing stops
  useEffect(() => {
    const t = setTimeout(loadUsers, 300);
    return () => clearTimeout(t);
  }, [loadUsers]);

  useEffect(() => {
    if (tab === "unteamed") loadUnteamed();
  }, [tab, loadUnteamed]);

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
      await Promise.all([loadUsers(), tab === "unteamed" ? loadUnteamed() : Promise.resolve()]);
      say(ok);
    } catch (e) {
      say(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = (u: UserRow) => {
    const action = u.isActive ? "deactivate" : "activate";
    if (!window.confirm(`${u.isActive ? "Deactivate" : "Activate"} ${u.name}?`)) return;
    run(() => api(`/api/coordinator/users/${u.id}`, "PATCH", { action }), `${u.name} ${action}d`);
  };

  const resetPassword = async (u: UserRow) => {
    if (!window.confirm(`Reset the password of ${u.name}? Their old password stops working.`)) return;
    if (busy) return;
    setBusy(true);
    try {
      const r = await api<{ tempPassword: string }>(`/api/coordinator/users/${u.id}`, "PATCH", { action: "reset-password" });
      setTemp({ name: u.name, password: r.tempPassword });
    } catch (e) {
      say(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const toast = notice && (
    <div role="status" className="pop fixed top-6 right-6 z-50 bg-primary text-primary-foreground px-5 py-3 rounded-xl shadow-lg text-sm">{notice}</div>
  );

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col gap-6">
      {toast}
      <h1 className="text-2xl font-bold">Users &amp; teams</h1>

      {temp && (
        <div role="alert" className="card-surface p-5 flex flex-col gap-2 border border-secondary">
          <p className="text-sm">
            New temporary password for <strong>{temp.name}</strong>. It is shown only once. Send it to them and ask them to
            change it at <code>/account/password</code>.
          </p>
          <code className="text-lg font-mono select-all">{temp.password}</code>
          <button className={`${outline} w-fit`} onClick={() => setTemp(null)}>Done</button>
        </div>
      )}

      <section className="card-surface p-6">
        <div className="flex flex-wrap bg-muted rounded-lg p-1 text-sm w-fit mb-5">
          {([["users", "All users"], ["unteamed", "Students without a team"]] as const).map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={`px-4 py-2 rounded-md ${tab === k ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>{l}</button>
          ))}
        </div>

        {tab === "users" && (
          <div className="flex flex-col gap-4">
            <div className="flex gap-2 flex-wrap">
              <input className={`${input} flex-1 min-w-48`} placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} />
              <select className={`${input} w-auto!`} value={role} onChange={(e) => setRole(e.target.value as "" | "student" | "teacher")}>
                <option value="">Students and teachers</option>
                <option value="student">Students</option>
                <option value="teacher">Teachers</option>
              </select>
            </div>

            {!users ? (
              <Loader fullScreen={false} message="Loading users..." />
            ) : (
              <ul className="divide-y divide-border">
                {users.length === 0 && <li className="py-8 text-center text-sm text-muted-foreground">No users found.</li>}
                {users.map((u) => (
                  <li key={u.id} className="flex items-center gap-3 py-3 flex-wrap">
                    <div className="flex-1 min-w-48">
                      <p className="font-medium">
                        {u.name} <span className="text-xs text-muted-foreground">({u.role}{u.idNumber ? ` • ${u.idNumber}` : ""})</span>
                        {!u.isActive && <span className="ml-2 badge-revision">disabled</span>}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {u.email} • application: {u.applicationStatus ?? "none this cycle"}
                      </p>
                    </div>
                    {u.applicationStatus === "rejected" && u.applicationId && (
                      <button
                        disabled={busy}
                        className={outline}
                        onClick={() => run(() => api(`/api/coordinator/applications/${u.applicationId}`, "PATCH", { decision: "pending" }), "Application reopened")}
                      >
                        Reopen application
                      </button>
                    )}
                    <button disabled={busy} className={outline} onClick={() => resetPassword(u)}>Reset password</button>
                    <button disabled={busy} className={outline} onClick={() => toggleActive(u)}>{u.isActive ? "Deactivate" : "Activate"}</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {tab === "unteamed" && (
          <>
            {!unteamed ? (
              <Loader fullScreen={false} message="Loading students..." />
            ) : (
              <ul className="divide-y divide-border">
                {unteamed.students.length === 0 && <li className="py-8 text-center text-sm text-muted-foreground">Every approved student is in a team.</li>}
                {unteamed.students.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 py-3 flex-wrap">
                    <div className="flex-1 min-w-48">
                      <p className="font-medium">{s.name} <span className="text-xs text-muted-foreground">{s.registrationNumber ?? ""}</span></p>
                      <p className="text-sm text-muted-foreground">{s.email}{s.skills.length ? ` • ${s.skills.slice(0, 3).join(", ")}` : ""}</p>
                    </div>
                    <select className={`${input} w-auto!`} value={pick[s.id] ?? ""} onChange={(e) => setPick({ ...pick, [s.id]: e.target.value })}>
                      <option value="">Choose a team</option>
                      {unteamed.teams.map((t) => (
                        <option key={t.id} value={t.id} disabled={t.seats === 0}>{t.name} · {t.seats} free</option>
                      ))}
                    </select>
                    <button
                      disabled={busy || !pick[s.id]}
                      className={primary}
                      onClick={() => run(() => api(`/api/coordinator/teams/${pick[s.id]}/members`, "POST", { userId: s.id }), `${s.name} added to the team`)}
                    >
                      Add to team
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </div>
  );
}
