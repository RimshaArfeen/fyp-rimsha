"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { readCycle, writeCycle, readApplications, clearApplications, Cycle } from "../../../lib/fyp-cycle";
import { readRequests, sendRequest, setRequestStatus, timeAgo, type SupRequest, type SupStatus } from "../../../lib/supervisor-requests";
import { Users, GraduationCap, UsersRound, Send, Rocket, Search, Check, ChevronRight, UserCheck } from "lucide-react";

type Row = { id: number; name: string; role: "student" | "teacher"; detail: string; date: string };

const phases = ["Applications", "Team formation", "Supervisor review", "Projects running"];

const applicants: Row[] = [
  { id: 1, name: "Ayesha Khan", role: "student", detail: "CS-2022-014 • React, Node.js", date: "12 Nov" },
  { id: 2, name: "Hamza Ali", role: "student", detail: "CS-2022-021 • MongoDB, Express", date: "12 Nov" },
  { id: 3, name: "Sara Noor", role: "student", detail: "CS-2022-033 • UI Design, Tailwind", date: "13 Nov" },
  { id: 4, name: "Zain Ahmed", role: "student", detail: "CS-2022-040 • React, Figma", date: "14 Nov" },
  { id: 5, name: "Maryam Siddiqui", role: "student", detail: "CS-2022-052 • Node.js, Prisma", date: "15 Nov" },
  { id: 6, name: "Dr. Sarah Ahmed", role: "teacher", detail: "AI, Web • 3 team slots", date: "11 Nov" },
  { id: 7, name: "Dr. Imran Qureshi", role: "teacher", detail: "Databases, Security • 2 team slots", date: "13 Nov" },
  { id: 8, name: "Ms. Hina Farooq", role: "teacher", detail: "Mobile, UI/UX • 4 team slots", date: "14 Nov" },
];

const statusBadge: Record<SupStatus, string> = { ACCEPTED: "badge-approved", PENDING: "badge-pending", DECLINED: "badge-revision" };
const statusLabel: Record<SupStatus, string> = { ACCEPTED: "Accepted", PENDING: "Pending", DECLINED: "Declined" };

const inputCls =
  "w-full px-4 py-2.5 border border-border rounded-lg bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring";

export default function CoordinatorPage() {
  const [cycle, setCycle] = useState<Cycle | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [submitted, setSubmitted] = useState<Row[]>([]);
  const [reqs, setReqs] = useState<SupRequest[]>([]);

  useEffect(() => {
    setCycle(readCycle());
    setSubmitted(readApplications());
    setReqs(readRequests());
    setLoaded(true);
    // keep the teams and requests fresh while this page is open
    const t = setInterval(() => setReqs(readRequests()), 3000);
    return () => clearInterval(t);
  }, []);

  const [name, setName] = useState("FYP 2026");
  const [deadline, setDeadline] = useState("");
  const [tab, setTab] = useState<"applicants" | "teams" | "requests">("applicants");
  const [roleFilter, setRoleFilter] = useState<"all" | "student" | "teacher">("all");
  const [query, setQuery] = useState("");
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [notice, setNotice] = useState("");
  const [assignFor, setAssignFor] = useState<string | null>(null);
  const [assignSup, setAssignSup] = useState("");

  const say = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 2600);
  };

  const startCycle = () => {
    if (!name.trim()) return say("Give the cycle a name first");
    if (!deadline) return say("Pick an application deadline");
    const c = { name: name.trim(), deadline, phase: 0 };
    writeCycle(c);
    setCycle(c);
    say(`${name.trim()} has started. Students and teachers can now apply.`);
  };

  const nextPhase = () => {
    if (!cycle || cycle.phase >= phases.length - 1) return;
    const next = cycle.phase + 1;
    const updated = { ...cycle, phase: next };
    writeCycle(updated);
    setCycle(updated);
    say(`Moved to: ${phases[next]}`);
  };

  const endCycle = () => {
    if (!confirmEnd) return setConfirmEnd(true);
    writeCycle(null);
    clearApplications();
    setSubmitted([]);
    setCycle(null);
    setConfirmEnd(false);
    say("Cycle ended");
  };

  const allApplicants = [...submitted, ...applicants];
  const q = query.trim().toLowerCase();
  const shown = allApplicants.filter(
    (a) => (roleFilter === "all" || a.role === roleFilter) && (!q || `${a.name} ${a.detail}`.toLowerCase().includes(q))
  );

  // Every teacher who applied is a supervisor. Slots come from "N team slots" in their application.
  const seen = new Set<string>();
  const supervisors = allApplicants
    .filter((a) => a.role === "teacher")
    .filter((a) => (seen.has(a.name) ? false : (seen.add(a.name), true)))
    .map((a) => {
      const m = a.detail.match(/(\d+) team slots/);
      const slots = m ? Number(m[1]) : 0;
      const used = reqs.filter((r) => r.supervisorName === a.name && r.status !== "DECLINED").length;
      return { name: a.name, slots, left: slots - used };
    });

  const assign = (t: SupRequest) => {
    if (!assignSup) return say("Choose a supervisor first");
    sendRequest({
      teamId: t.teamId,
      teamName: t.teamName,
      project: t.project,
      description: t.description,
      lead: t.lead,
      members: t.members,
      supervisorId: "",
      supervisorName: assignSup,
    });
    setRequestStatus(t.teamId, "ACCEPTED");
    setReqs(readRequests());
    setAssignFor(null);
    setAssignSup("");
    say(`${assignSup} assigned to ${t.teamName}`);
  };

  const studentCount = allApplicants.filter((a) => a.role === "student").length;
  const teacherCount = allApplicants.filter((a) => a.role === "teacher").length;
  const pendingCount = reqs.filter((t) => t.status === "PENDING").length;

  const stats = [
    { label: "Students applied", value: studentCount, icon: GraduationCap },
    { label: "Teachers applied", value: teacherCount, icon: Users },
    { label: "Teams with requests", value: reqs.length, icon: UsersRound },
    { label: "Pending supervisor requests", value: pendingCount, icon: Send },
  ];

  return (
    <div className="w-full flex flex-col gap-8">
      {/* Hero */}
      <section
        className="fade-up relative overflow-hidden rounded-2xl p-8 md:p-10 text-primary-foreground flex items-center justify-between gap-6 flex-wrap"
        style={{ background: "linear-gradient(135deg, var(--color-primary), var(--color-primary-hover))" }}
      >
        <div className="float-slow absolute -top-10 -right-8 w-44 h-44 rounded-full bg-secondary/20" />
        <div className="float-slow absolute -bottom-12 left-1/3 w-32 h-32 rounded-full bg-white/10" style={{ animationDelay: "1.5s" }} />
        <div className="relative z-10">
          <p className="text-sm opacity-80 mb-1">Coordinator Dashboard</p>
          <h1 className="text-3xl font-bold mb-1">{cycle ? cycle.name : "No active FYP cycle"}</h1>
          <p className="text-sm opacity-80">
            {cycle ? `Phase ${cycle.phase + 1} of ${phases.length}: ${phases[cycle.phase]}` : "Start a cycle so students and teachers can apply."}
          </p>
        </div>
        {cycle && (
          <div className="relative z-10 flex items-center gap-3">
            <span className="badge-approved">Open</span>
            <button
              onClick={endCycle}
              onBlur={() => setConfirmEnd(false)}
              className={`px-4 py-2 rounded-lg text-sm transition ${confirmEnd ? "bg-secondary text-secondary-foreground font-medium" : "border border-white/30 hover:bg-white/10"}`}
            >
              {confirmEnd ? "Confirm end?" : "End cycle"}
            </button>
          </div>
        )}
      </section>

      {notice && (
        <div className="pop fixed top-6 right-6 z-50 bg-primary text-primary-foreground px-5 py-3 rounded-xl shadow-lg text-sm">{notice}</div>
      )}

      {/* STEP 1: start the cycle */}
      {!loaded ? null : !cycle ? (
        <section className="fade-up card-surface p-8 max-w-2xl" style={{ animationDelay: "100ms" }}>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-11 h-11 rounded-xl bg-secondary text-secondary-foreground flex items-center justify-center"><Rocket className="w-5 h-5" /></div>
            <h2 className="text-xl font-semibold">Start a new FYP cycle</h2>
          </div>
          <p className="text-sm text-muted-foreground mb-6">
            Once you start, every student and teacher will see the FYP application form. Team search and supervisor requests unlock after they apply.
          </p>
          <div className="grid sm:grid-cols-2 gap-4 mb-6">
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">Cycle name</label>
              <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">Application deadline</label>
              <input type="date" className={inputCls} value={deadline} onChange={(e) => setDeadline(e.target.value)} />
            </div>
          </div>
          <button onClick={startCycle} className="flex items-center gap-2 px-6 py-3 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover hover:scale-105 transition">
            <Rocket className="w-4 h-4" /> Start {name.trim() || "cycle"}
          </button>
        </section>
      ) : (
        <>
          {/* Phase stepper */}
          <section className="fade-up card-surface p-6" style={{ animationDelay: "100ms" }}>
            <div className="flex items-center justify-between flex-wrap gap-4 mb-6">
              <div>
                <h2 className="font-semibold text-lg">Cycle progress</h2>
                <p className="text-sm text-muted-foreground">
                  Application deadline: {new Date(cycle.deadline).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                </p>
              </div>
              <div className="flex items-center gap-3 flex-wrap">
              <Link href="/apply" className="px-4 py-2.5 rounded-lg border border-border text-sm hover:bg-accent transition">View application form</Link>
              {cycle.phase < phases.length - 1 ? (
                <button onClick={nextPhase} className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-secondary text-secondary-foreground text-sm font-medium hover:scale-105 transition">
                  Start {phases[cycle.phase + 1]} <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <span className="badge-approved">All phases complete</span>
              )}
              </div>
            </div>
            <ol className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {phases.map((p, i) => {
                const done = i < cycle.phase;
                const current = i === cycle.phase;
                return (
                  <li key={p} className={`rounded-xl border p-4 transition ${current ? "border-secondary bg-accent" : "border-border"}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold mb-2 ${done ? "bg-primary text-primary-foreground" : current ? "bg-secondary text-secondary-foreground" : "bg-muted text-muted-foreground"}`}>
                      {done ? <Check className="w-4 h-4" /> : i + 1}
                    </div>
                    <p className="text-sm font-medium">{p}</p>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* Stats */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-6">
            {stats.map(({ label, value, icon: Icon }, i) => (
              <div key={label} className="fade-up lift card-surface p-6 flex items-center gap-4" style={{ animationDelay: `${i * 80}ms` }}>
                <div className="w-12 h-12 shrink-0 rounded-xl bg-accent text-primary flex items-center justify-center"><Icon className="w-5 h-5" /></div>
                <div>
                  <p className="text-3xl font-bold leading-none">{value}</p>
                  <p className="text-sm text-muted-foreground mt-1">{label}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Tabs */}
          <section className="fade-up card-surface p-6" style={{ animationDelay: "200ms" }}>
            <div className="flex bg-muted rounded-lg p-1 text-sm w-fit mb-6">
              {([["applicants", "Applicants"], ["teams", "Teams"], ["requests", "Supervisor requests"]] as const).map(([key, label]) => (
                <button key={key} onClick={() => setTab(key)} className={`px-4 py-2 rounded-md transition ${tab === key ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
                  {label}
                </button>
              ))}
            </div>

            {tab === "applicants" && (
              <>
                <div className="flex flex-wrap items-center gap-3 mb-5">
                  <div className="flex items-center gap-2 flex-1 min-w-56 px-3 border border-border rounded-lg bg-background focus-within:ring-2 focus-within:ring-ring">
                    <Search className="w-4 h-4 shrink-0 text-muted-foreground" />
                    <input className="w-full py-2.5 bg-transparent text-sm outline-none" placeholder="Search by name, skill or roll number" value={query} onChange={(e) => setQuery(e.target.value)} />
                  </div>
                  <div className="flex gap-2">
                    {(["all", "student", "teacher"] as const).map((r) => (
                      <button key={r} onClick={() => setRoleFilter(r)} className={`px-4 py-1.5 rounded-full text-sm capitalize transition ${roleFilter === r ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-accent"}`}>
                        {r === "all" ? "All" : r + "s"}
                      </button>
                    ))}
                  </div>
                </div>
                {shown.length === 0 ? (
                  <p className="text-center text-sm text-muted-foreground py-10">No applicants match your search.</p>
                ) : (
                  <ul className="divide-y divide-border">
                    {shown.map((a) => (
                      <li key={a.id} className="pop flex items-center gap-4 py-4">
                        <div className={`w-11 h-11 shrink-0 rounded-full font-semibold flex items-center justify-center ${a.role === "teacher" ? "bg-secondary text-secondary-foreground" : "bg-primary text-primary-foreground"}`}>{a.name.charAt(0)}</div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium">{a.name}</p>
                          <p className="text-sm text-muted-foreground truncate">{a.detail}</p>
                        </div>
                        <span className="text-xs text-muted-foreground hidden sm:block">Applied {a.date}</span>
                        <span className={a.role === "teacher" ? "badge-pending" : "badge-approved"}>{a.role === "teacher" ? "Teacher" : "Student"}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}

            {tab === "teams" && (
              reqs.length === 0 ? (
                <p className="text-center text-sm text-muted-foreground py-10">
                  No teams yet. A team shows up here after its lead sends a supervisor request.
                </p>
              ) : (
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
                  {reqs.map((t) => (
                    <div key={t.teamId} className="pop lift rounded-xl border border-border p-5 flex flex-col gap-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold">{t.teamName}</p>
                          <p className="text-sm text-secondary font-medium">{t.project || "Project title not added yet"}</p>
                        </div>
                        <span className={`whitespace-nowrap ${statusBadge[t.status]}`}>{statusLabel[t.status]}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">Lead: {t.lead} • {t.members.length} members</p>
                      <p className="text-sm text-muted-foreground">Supervisor: {t.supervisorName || "Not chosen yet"}</p>
                      {t.status === "DECLINED" && t.reason && (
                        <p className="text-sm text-muted-foreground">Reason: {t.reason}</p>
                      )}

                      {t.status !== "ACCEPTED" && assignFor !== t.teamId && (
                        <button
                          onClick={() => { setAssignFor(t.teamId); setAssignSup(""); }}
                          className="mt-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-border text-sm hover:bg-accent transition"
                        >
                          <UserCheck className="w-4 h-4" />
                          {t.status === "PENDING" ? "Change supervisor" : "Assign new supervisor"}
                        </button>
                      )}

                      {assignFor === t.teamId && (
                        <div className="mt-1 flex flex-col gap-2">
                          <select className={inputCls} value={assignSup} onChange={(e) => setAssignSup(e.target.value)}>
                            <option value="">Choose a supervisor</option>
                            {supervisors.map((s) => (
                              <option key={s.name} value={s.name} disabled={s.left <= 0 && s.name !== t.supervisorName}>
                                {s.name} · {Math.max(s.left, 0)} of {s.slots} slots left{s.left <= 0 ? " (Full)" : ""}
                              </option>
                            ))}
                          </select>
                          <div className="flex gap-2">
                            <button onClick={() => setAssignFor(null)} className="flex-1 px-4 py-2 rounded-lg border border-border text-sm hover:bg-accent transition">Cancel</button>
                            <button onClick={() => assign(t)} className="flex-1 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover transition">Assign</button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )
            )}

            {tab === "requests" && (
              reqs.length === 0 ? (
                <p className="text-center text-sm text-muted-foreground py-10">No supervisor requests yet.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {reqs.map((t) => (
                    <li key={t.teamId} className="pop flex items-center gap-4 py-4 flex-wrap">
                      <div className="flex-1 min-w-48">
                        <p className="font-medium">{t.teamName} → {t.supervisorName || "No supervisor"}</p>
                        <p className="text-sm text-muted-foreground">
                          {t.project || "Project title not added yet"} • sent {timeAgo(t.sentAt)}
                        </p>
                      </div>
                      <span className={statusBadge[t.status]}>{statusLabel[t.status]}</span>
                    </li>
                  ))}
                </ul>
              )
            )}
          </section>
        </>
      )}
    </div>
  );
}