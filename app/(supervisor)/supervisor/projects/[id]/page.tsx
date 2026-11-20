
// app/(supervisor)/supervisor/projects/[id]/page.tsx
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
     ArrowLeft, CheckCircle2, Clock, RotateCcw, Users, FileText, MessageSquare,
     AlertCircle, Eye, ListChecks,
} from "lucide-react";
import Badge from "../../../../../components/project-dashboard/ui/Badge";
import Loader from "../../../../../components/Loader";
import CountUp from "../../../../../components/student/CountUp";
import { useSupervisorStore, type LiveMilestone } from "../../../../../lib/supervisor-store";
import SupervisorFeedbackTab from "../../../../../components/project-dashboard/tabs/SupervisorFeedbackTab";

type ProjectData = {
     id: string;
     title: string;
     description: string;
     status: string;
     teamName: string;
     supervisor: string | null;
     startISO: string | null;
     endISO: string | null;
     members: { id: string; name: string; initials: string; isLead: boolean; online: boolean }[];
     tasks: { total: number; done: number };
};

type Tab = "milestones" | "submissions" | "feedback";

const label = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const fmt = (iso: string | null) =>
     iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "Not set";

const inputCls =
     "w-full px-4 py-2.5 border border-border rounded-lg bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring";

function ReviewBox({ milestone, onDone }: { milestone: LiveMilestone; onDone: (msg: string) => void }) {
     const { review } = useSupervisorStore();
     const [comment, setComment] = useState("");
     const [busy, setBusy] = useState(false);
     const [error, setError] = useState("");

     const decide = async (d: "approved" | "revision") => {
          if (busy) return;
          const text = comment.trim() || (d === "approved" ? "Approved." : "");
          if (!text) return setError("Write what the team needs to change.");
          setBusy(true);
          setError("");
          try {
               await review(milestone.id, d, text);
               onDone(d === "approved" ? `Approved: ${milestone.title}` : `Revision requested: ${milestone.title}`);
          } catch (e) {
               setError(e instanceof Error ? e.message : "Could not save the review");
               setBusy(false);
          }
     };

     return (
          <div className="mt-3 flex flex-col gap-2 rounded-lg border border-dashed border-border p-3">
               <p className="text-sm font-medium">Review this submission</p>
               <textarea
                    className={inputCls}
                    rows={2}
                    maxLength={2000}
                    placeholder="Write your feedback for the team"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
               />
               {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
               <div className="flex justify-end gap-2">
                    <button
                         onClick={() => decide("revision")}
                         disabled={busy}
                         className="px-4 py-2 rounded-lg border border-border text-sm hover:bg-accent transition disabled:opacity-50"
                    >
                         Request revision
                    </button>
                    <button
                         onClick={() => decide("approved")}
                         disabled={busy}
                         className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover transition disabled:opacity-50"
                    >
                         {busy ? "Saving…" : "Approve"}
                    </button>
               </div>
          </div>
     );
}

export default function SupervisorProjectPage() {
     const { id } = useParams<{ id: string }>();
     const { milestones, submissions, feedback, loading: storeLoading } = useSupervisorStore();

     const [project, setProject] = useState<ProjectData | null>(null);
     const [loading, setLoading] = useState(true);
     const [error, setError] = useState("");
     const [tab, setTab] = useState<Tab>("milestones");
     const [notice, setNotice] = useState("");

     const say = (msg: string) => {
          setNotice(msg);
          setTimeout(() => setNotice(""), 2600);
     };

     const load = useCallback(async () => {
          setLoading(true);
          setError("");
          try {
               const res = await fetch(`/api/supervisor/projects/${id}`, { cache: "no-store" });
               const json = await res.json().catch(() => null);
               if (!res.ok || !json) throw new Error(json?.error ?? `Request failed (${res.status})`);
               setProject(json as ProjectData);
          } catch (e) {
               setError(e instanceof Error ? e.message : "Could not load the project");
          } finally {
               setLoading(false);
          }
     }, [id]);

     useEffect(() => { load(); }, [load]);

     if (loading || storeLoading) return <Loader fullScreen message="Loading project..." />;

     if (error || !project) {
          return (
               <div className="max-w-md mx-auto card-surface p-10 text-center pop flex flex-col items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-accent text-destructive flex items-center justify-center">
                         <AlertCircle className="w-6 h-6" />
                    </div>
                    <p className="font-medium">{error || "Project not found"}</p>
                    <div className="flex gap-2">
                         <Link href="/supervisor" className="px-4 py-2 rounded-lg border border-border text-sm hover:bg-accent transition">
                              Back to dashboard
                         </Link>
                         <button onClick={load} className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover transition">
                              Try again
                         </button>
                    </div>
               </div>
          );
     }

     // data for THIS project only (the store holds every project of this supervisor)
     const ms = milestones.filter((m) => m.projectId === project.id);
     const subs = submissions.filter((s) => s.projectId === project.id);
     const fbs = feedback.filter((f) => f.projectId === project.id);

     const total = ms.length;
     const approved = ms.filter((m) => m.status === "approved").length;
     const waiting = ms.filter((m) => m.status === "pending" && m.waiting).length;
     const revision = ms.filter((m) => m.status === "revision").length;
     const progress = total ? Math.round((approved / total) * 100) : 0;

     const statusLabel = label(project.status.toLowerCase());
     const statusClass = /approved|active/i.test(project.status) ? "badge-approved" : "badge-pending";

     const stats = [
          { label: "Approved", value: approved, suffix: `/${total}`, icon: CheckCircle2 },
          { label: "Waiting for review", value: waiting, suffix: "", icon: Clock },
          { label: "Needs revision", value: revision, suffix: "", icon: RotateCcw },
          { label: "Team members", value: project.members.length, suffix: "", icon: Users },
     ];

     const tabs: { id: Tab; label: string; count: number }[] = [
          { id: "milestones", label: "Milestones", count: ms.length },
          { id: "submissions", label: "Submissions", count: subs.length },
          { id: "feedback", label: "Feedback", count: fbs.length },
     ];

     return (
          <div className="w-full max-w-6xl mx-auto flex flex-col gap-6">
               {notice && (
                    <div className="pop fixed top-6 right-6 z-50 bg-primary text-primary-foreground px-5 py-3 rounded-xl shadow-lg text-sm">
                         {notice}
                    </div>
               )}

               <Link href="/supervisor" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground w-fit">
                    <ArrowLeft className="w-4 h-4" /> Back to dashboard
               </Link>

               {/* Hero */}
               <section
                    className="fade-up relative overflow-hidden rounded-2xl p-6 md:p-8 text-primary-foreground flex items-center justify-between gap-6 flex-wrap"
                    style={{ background: "linear-gradient(135deg, var(--color-primary), var(--color-primary-hover))" }}
               >
                    <div className="float-slow absolute -top-10 -right-10 w-48 h-48 rounded-full bg-secondary/20" />
                    <div className="float-slow absolute -bottom-12 left-1/3 w-32 h-32 rounded-full bg-white/10" style={{ animationDelay: "1.5s" }} />
                    <div className="relative z-10 min-w-0">
                         <div className="flex items-center gap-2 mb-1">
                              <p className="text-sm opacity-80">Project</p>
                              <span className={statusClass}>{statusLabel}</span>
                         </div>
                         <h1 className="text-3xl font-bold mb-1 break-words">{project.title}</h1>
                         <p className="text-sm opacity-80">{project.teamName} &bull; Supervisor view</p>
                    </div>
                    <div className="relative z-10 text-center">
                         <p className="text-4xl font-bold leading-none"><CountUp to={progress} />%</p>
                         <p className="text-xs opacity-80 mt-1">Project progress</p>
                    </div>
               </section>

               <div className="flex items-center gap-2 rounded-lg bg-accent text-primary text-sm px-3 py-2">
                    <Eye className="w-4 h-4 shrink-0" />
                    You have view and review access. The team manages the project, milestones and tasks.
               </div>

               {/* Stats */}
               <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {stats.map(({ label: l, value, suffix, icon: Icon }, i) => (
                         <div key={l} className="fade-up lift card-surface p-4 flex items-center gap-3" style={{ animationDelay: `${i * 80}ms` }}>
                              <div className="w-11 h-11 rounded-xl bg-accent text-primary flex items-center justify-center">
                                   <Icon className="w-5 h-5" />
                              </div>
                              <div>
                                   <p className="text-2xl font-bold leading-none">
                                        <CountUp to={value} />{suffix}
                                   </p>
                                   <p className="text-xs text-muted-foreground mt-1">{l}</p>
                              </div>
                         </div>
                    ))}
               </div>

               <div className="grid lg:grid-cols-3 gap-6">
                    {/* Tabs */}
                    <section className="lg:col-span-2 min-w-0 fade-up card-surface p-5" style={{ animationDelay: "150ms" }}>
                         <div className="flex bg-muted rounded-lg p-1 text-xs mb-4 w-fit flex-wrap">
                              {tabs.map((t) => (
                                   <button
                                        key={t.id}
                                        onClick={() => setTab(t.id)}
                                        className={`px-3 py-1 rounded-md transition ${tab === t.id ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
                                   >
                                        {t.label} ({t.count})
                                   </button>
                              ))}
                         </div>

                         {tab === "milestones" && (
                              <ul className="flex flex-col gap-3">
                                   {ms.length === 0 && <li className="py-8 text-center text-sm text-muted-foreground">No milestones yet.</li>}
                                   {ms.map((m) => {
                                        const mSubs = subs.filter((s) => s.milestoneId === m.id);
                                        const isWaiting = m.status === "pending" && m.waiting;
                                        return (
                                             <li key={m.id} className="pop rounded-xl border border-border p-4">
                                                  <div className="flex items-start justify-between gap-3">
                                                       <div className="min-w-0">
                                                            <h3 className="font-semibold truncate">{m.title}</h3>
                                                            <p className="text-xs text-muted-foreground">
                                                                 Due {m.due} • {mSubs.length} submission{mSubs.length === 1 ? "" : "s"}
                                                            </p>
                                                       </div>
                                                       {m.status === "approved" && <Badge variant="approved">Approved</Badge>}
                                                       {m.status === "revision" && <Badge variant="revision">Needs revision</Badge>}
                                                       {isWaiting && <Badge variant="pending">Waiting for review</Badge>}
                                                       {m.status === "pending" && !m.waiting && (
                                                            <span className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground">
                                                                 Not submitted
                                                            </span>
                                                       )}
                                                  </div>
                                                  {isWaiting && <ReviewBox milestone={m} onDone={say} />}
                                             </li>
                                        );
                                   })}
                              </ul>
                         )}

                         {tab === "submissions" && (
                              <ul className="flex flex-col gap-3">
                                   {subs.length === 0 && <li className="py-8 text-center text-sm text-muted-foreground">No submissions yet.</li>}
                                   {subs.map((s) => (
                                        <li key={s.id} className="pop rounded-xl border border-border p-4 flex flex-col gap-2">
                                             <div className="flex items-start justify-between gap-3">
                                                  <div className="min-w-0">
                                                       <h3 className="font-semibold truncate">{s.milestone}</h3>
                                                       <p className="text-xs text-muted-foreground">{s.submittedBy} • {s.date} • v{s.version}</p>
                                                  </div>
                                                  <Badge variant={s.status}>{label(s.status)}</Badge>
                                             </div>
                                             <p className="flex items-center gap-2 text-sm">
                                                  <FileText className="w-4 h-4 text-secondary shrink-0" />
                                                  {s.fileUrl ? (
                                                       <a href={s.fileUrl} target="_blank" rel="noreferrer" className="hover:underline truncate">
                                                            {s.fileName || "Open file"}
                                                       </a>
                                                  ) : (
                                                       s.fileName || "No file name recorded"
                                                  )}
                                             </p>
                                             {s.note && (
                                                  <p className="text-sm"><span className="text-muted-foreground">Note: </span>{s.note}</p>
                                             )}
                                        </li>
                                   ))}
                              </ul>
                         )}

                         {tab === "feedback" && <SupervisorFeedbackTab projectId={project.id} />}
                    </section>

                    <div className="flex flex-col gap-6">
                         {/* Details */}
                         <section className="fade-up card-surface p-5" style={{ animationDelay: "200ms" }}>
                              <h2 className="font-semibold mb-3">Project details</h2>
                              <p className="mb-4 whitespace-pre-wrap break-words text-sm text-muted-foreground">
                                   {project.description || "No description yet."}
                              </p>
                              <dl className="flex flex-col gap-2 text-sm">
                                   <div className="flex justify-between gap-3">
                                        <dt className="text-muted-foreground">Team</dt>
                                        <dd className="font-medium text-right">{project.teamName}</dd>
                                   </div>
                                   <div className="flex justify-between gap-3">
                                        <dt className="text-muted-foreground">Started</dt>
                                        <dd className="font-medium">{fmt(project.startISO)}</dd>
                                   </div>
                                   <div className="flex justify-between gap-3">
                                        <dt className="text-muted-foreground">Ends</dt>
                                        <dd className="font-medium">{fmt(project.endISO)}</dd>
                                   </div>
                              </dl>
                              <div className="mt-4">
                                   <div className="flex justify-between text-xs text-muted-foreground mb-1">
                                        <span>Milestones approved</span>
                                        <span>{progress}%</span>
                                   </div>
                                   <div className="h-2 rounded-full bg-muted overflow-hidden">
                                        <div className="h-full bg-secondary transition-all duration-1000" style={{ width: `${progress}%` }} />
                                   </div>
                              </div>
                              <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                                   <ListChecks className="w-4 h-4" />
                                   Team tasks: {project.tasks.done}/{project.tasks.total} done
                              </p>
                         </section>

                         {/* Team */}
                         <section className="fade-up card-surface p-5" style={{ animationDelay: "250ms" }}>
                              <h2 className="font-semibold mb-3">Team Members</h2>
                              <ul className="flex flex-col gap-3">
                                   {project.members.map((m) => (
                                        <li key={m.id} className="flex items-center gap-3">
                                             <div className="relative">
                                                  <div className={`w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-semibold ${m.isLead ? "ring-2 ring-secondary" : ""}`}>
                                                       {m.initials}
                                                  </div>
                                                  <span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full ring-2 ring-card ${m.online ? "bg-success" : "bg-muted-foreground"}`} />
                                             </div>
                                             <div className="min-w-0 flex-1">
                                                  <p className="text-sm font-medium truncate">{m.name}</p>
                                                  <p className="text-xs text-muted-foreground">{m.isLead ? "Team Lead" : "Member"}</p>
                                             </div>
                                        </li>
                                   ))}
                              </ul>
                         </section>
                    </div>
               </div>
          </div>
     );
}