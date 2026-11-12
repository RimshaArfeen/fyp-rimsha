
// app/(supervisor)/supervisor/profile/page.tsx
"use client";

import { useCallback, useEffect, useState, KeyboardEvent, ReactNode } from "react";
import {
     Mail, Phone, GraduationCap, Link2, Pencil, Check, X, Plus, Award, BookOpen,
     Sparkles, Loader2, Code, Briefcase, Globe, ExternalLink, AlertCircle, UserRound,
     Building2, Hash, MapPin, Flag, School, Users, FlaskConical, FileText, Clock, BadgeCheck,
} from "lucide-react";
import CountUp from "../../../../components/student/CountUp";
import Loader from "../../../../components/Loader";

type Profile = {
     name: string;
     email: string;
     phone: string;
     university: string;
     department: string;
     designation: string;
     employeeId: string;
     city: string;
     country: string;
     github: string;
     linkedin: string;
     portfolio: string;
     researchAreas: string[];
     supervisionDomains: string[];
     publications: string[];
     maxProjects: string; // string for the <input>
};

type Stats = { active: number; pending: number };

type ApiProfile = {
     name: string;
     email: string;
     role: string;
     phone: string | null;
     university: string | null;
     department: string | null;
     designation: string | null;
     employeeId: string | null;
     city: string | null;
     country: string | null;
     github: string | null;
     linkedin: string | null;
     portfolio: string | null;
     researchAreas: string[];
     supervisionDomains: string[];
     publications: string[];
     maxProjects: number;
     activeProjects: number;
     pendingProjects: number;
};

const blank: Profile = {
     name: "", email: "", phone: "", university: "", department: "", designation: "",
     employeeId: "", city: "", country: "", github: "", linkedin: "", portfolio: "",
     researchAreas: [], supervisionDomains: [], publications: [], maxProjects: "5",
};

const toForm = (d: ApiProfile): Profile => ({
     name: d.name,
     email: d.email,
     phone: d.phone ?? "",
     university: d.university ?? "",
     department: d.department ?? "",
     designation: d.designation ?? "",
     employeeId: d.employeeId ?? "",
     city: d.city ?? "",
     country: d.country ?? "",
     github: d.github ?? "",
     linkedin: d.linkedin ?? "",
     portfolio: d.portfolio ?? "",
     researchAreas: d.researchAreas ?? [],
     supervisionDomains: d.supervisionDomains ?? [],
     publications: d.publications ?? [],
     maxProjects: String(d.maxProjects ?? 5),
});

const inputCls =
     "w-full px-3 py-2 border border-border rounded-lg bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring";

const linkFields = [
     { key: "github", label: "GitHub", placeholder: "github.com/username", icon: Code },
     { key: "linkedin", label: "LinkedIn", placeholder: "linkedin.com/in/username", icon: Briefcase },
     { key: "portfolio", label: "Website / Lab page", placeholder: "yourlab.edu.pk", icon: Globe },
] as const;

/* ---------- small presentational helpers ---------- */

function SectionHeader({ icon: Icon, title, hint }: { icon: typeof Mail; title: string; hint?: string }) {
     return (
          <div className="flex items-center justify-between gap-3 mb-5">
               <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-accent text-primary flex items-center justify-center">
                         <Icon className="w-4 h-4" />
                    </div>
                    <h2 className="font-semibold">{title}</h2>
               </div>
               {hint && <span className="text-xs text-muted-foreground hidden sm:block">{hint}</span>}
          </div>
     );
}

function InfoRow({ icon: Icon, label, children }: { icon: typeof Mail; label: string; children: ReactNode }) {
     return (
          <div className="flex items-center gap-3 rounded-xl border border-border p-3 transition hover:bg-accent/40">
               <div className="w-10 h-10 shrink-0 rounded-xl bg-accent text-primary flex items-center justify-center">
                    <Icon className="w-4 h-4" />
               </div>
               <div className="flex-1 min-w-0">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground mb-0.5">{label}</p>
                    {children}
               </div>
          </div>
     );
}

function TextField({
     icon, label, editing, value, onChange, placeholder, maxLength,
}: {
     icon: typeof Mail;
     label: string;
     editing: boolean;
     value: string;
     onChange: (v: string) => void;
     placeholder?: string;
     maxLength?: number;
}) {
     return (
          <InfoRow icon={icon} label={label}>
               {editing ? (
                    <input
                         className={inputCls}
                         value={value}
                         placeholder={placeholder}
                         maxLength={maxLength}
                         onChange={(e) => onChange(e.target.value)}
                    />
               ) : (
                    <p className="text-sm font-medium truncate">
                         {value || <span className="text-muted-foreground font-normal">Not added</span>}
                    </p>
               )}
          </InfoRow>
     );
}

// Editable list of short tags (research areas, supervision domains)
function TagEditor({
     items, editing, onChange, max, placeholder, emptyTitle, emptyHint,
}: {
     items: string[];
     editing: boolean;
     onChange: (next: string[]) => void;
     max: number;
     placeholder: string;
     emptyTitle: string;
     emptyHint: string;
}) {
     const [value, setValue] = useState("");
     const [err, setErr] = useState("");

     const add = () => {
          const s = value.trim();
          if (!s) return;
          if (items.some((x) => x.toLowerCase() === s.toLowerCase())) { setValue(""); return; }
          if (items.length >= max) { setErr(`You can add up to ${max}`); return; }
          setErr("");
          onChange([...items, s]);
          setValue("");
     };
     const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
          if (e.key === "Enter") { e.preventDefault(); add(); }
     };

     return (
          <>
               {items.length === 0 && !editing && (
                    <div className="rounded-xl border border-dashed border-border p-6 text-center">
                         <p className="text-sm font-medium mb-1">{emptyTitle}</p>
                         <p className="text-sm text-muted-foreground">{emptyHint}</p>
                    </div>
               )}
               {items.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                         {items.map((t) => (
                              <span key={t} className="pop badge-approved flex items-center gap-1.5">
                                   {t}
                                   {editing && (
                                        <button
                                             onClick={() => onChange(items.filter((x) => x !== t))}
                                             aria-label={`Remove ${t}`}
                                             className="rounded-full hover:bg-black/10 p-0.5 transition"
                                        >
                                             <X className="w-3 h-3" />
                                        </button>
                                   )}
                              </span>
                         ))}
                    </div>
               )}
               {editing && (
                    <>
                         <div className="flex gap-2 mt-4">
                              <input className={inputCls} placeholder={placeholder} maxLength={50} value={value}
                                   onChange={(e) => setValue(e.target.value)} onKeyDown={onKey} />
                              <button onClick={add} className="flex items-center gap-1 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover transition whitespace-nowrap">
                                   <Plus className="w-4 h-4" /> Add
                              </button>
                         </div>
                         {err && <p role="alert" className="text-xs text-destructive mt-2">{err}</p>}
                    </>
               )}
          </>
     );
}

export default function SupervisorProfilePage() {
     const [profile, setProfile] = useState<Profile>(blank);
     const [draft, setDraft] = useState<Profile>(blank);
     const [stats, setStats] = useState<Stats>({ active: 0, pending: 0 });

     const [loading, setLoading] = useState(true);
     const [loadError, setLoadError] = useState("");
     const [editing, setEditing] = useState(false);
     const [saving, setSaving] = useState(false);
     const [saveError, setSaveError] = useState("");
     const [saved, setSaved] = useState(false);
     const [newPub, setNewPub] = useState("");

     const apply = (d: ApiProfile) => {
          setProfile(toForm(d));
          setStats({ active: d.activeProjects, pending: d.pendingProjects });
     };

     const load = useCallback(async () => {
          setLoading(true);
          setLoadError("");
          try {
               const res = await fetch("/api/supervisor/me", { cache: "no-store" });
               const data = await res.json().catch(() => null);
               if (!res.ok || !data) throw new Error(data?.error ?? `Request failed (${res.status})`);
               apply(data as ApiProfile);
          } catch (e) {
               console.error("GET /api/supervisor/me failed:", e);
               setLoadError(e instanceof Error ? e.message : "Could not load your profile.");
          } finally {
               setLoading(false);
          }
     }, []);

     useEffect(() => { load(); }, [load]);

     const view = editing ? draft : profile;

     const startEdit = () => { setDraft(profile); setEditing(true); setSaved(false); setSaveError(""); };
     const cancel = () => { setEditing(false); setNewPub(""); setSaveError(""); };

     const save = async () => {
          const cap = Number(draft.maxProjects);
          if (!Number.isInteger(cap) || cap < 1 || cap > 20) {
               setSaveError("Capacity must be a whole number between 1 and 20");
               return;
          }
          if (draft.name.trim().length < 2) {
               setSaveError("Please enter your full name");
               return;
          }

          setSaving(true);
          setSaveError("");
          try {
               const res = await fetch("/api/supervisor/me", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                         name: draft.name,
                         phone: draft.phone,
                         university: draft.university,
                         department: draft.department,
                         designation: draft.designation,
                         employeeId: draft.employeeId,
                         city: draft.city,
                         country: draft.country,
                         github: draft.github,
                         linkedin: draft.linkedin,
                         portfolio: draft.portfolio,
                         researchAreas: draft.researchAreas,
                         supervisionDomains: draft.supervisionDomains,
                         publications: draft.publications,
                         maxProjects: cap,
                    }),
               });
               const data = await res.json().catch(() => null);
               if (!res.ok || !data) {
                    setSaveError(data?.error ?? "Could not save changes");
                    return;
               }
               apply(data as ApiProfile); // show what the server actually stored
               setEditing(false);
               setNewPub("");
               setSaved(true);
               setTimeout(() => setSaved(false), 2500);
          } catch {
               setSaveError("Network error. Please try again.");
          } finally {
               setSaving(false);
          }
     };

     const addPublication = () => {
          const s = newPub.trim();
          if (!s) return;
          if (draft.publications.some((x) => x.toLowerCase() === s.toLowerCase())) { setNewPub(""); return; }
          if (draft.publications.length >= 30) { setSaveError("You can add up to 30 publications"); return; }
          setSaveError("");
          setDraft({ ...draft, publications: [...draft.publications, s] });
          setNewPub("");
     };

     if (loading) return <Loader fullScreen message="Loading profile..." />;

     if (loadError) {
          return (
               <div className="max-w-md mx-auto card-surface p-10 text-center pop flex flex-col items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-accent text-destructive flex items-center justify-center">
                         <AlertCircle className="w-6 h-6" />
                    </div>
                    <p className="font-medium">{loadError}</p>
                    <p className="text-sm text-muted-foreground">Check your connection and try again.</p>
                    <button onClick={load} className="mt-1 px-5 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover transition">
                         Try again
                    </button>
               </div>
          );
     }

     const capacity = Number(view.maxProjects) > 0 ? Number(view.maxProjects) : 0;
     const usedPct = capacity ? Math.min((stats.active / capacity) * 100, 100) : 0;
     const slotsLeft = Math.max(capacity - stats.active, 0);

     // display-only: how complete the profile looks
     const completenessFields = [
          view.name, view.phone, view.university, view.department, view.designation,
          view.employeeId, view.city, view.country, view.github, view.linkedin, view.portfolio,
     ];
     const listsFilled = [view.researchAreas, view.supervisionDomains, view.publications].filter((l) => l.length > 0).length;
     const completeness = Math.round(
          ((completenessFields.filter((v) => v.trim() !== "").length + listsFilled) /
               (completenessFields.length + 3)) * 100
     );

     const headerSub = [view.designation, view.department].filter(Boolean).join(" • ");

     return (
          <div className="max-w-4xl mx-auto flex flex-col gap-6">
               {/* Cover + header */}
               <section className="fade-up card-surface">
                    <div
                         className="relative h-40 md:h-44 rounded-t-xl overflow-hidden"
                         style={{ background: "linear-gradient(135deg, var(--color-primary), var(--color-primary-hover))" }}
                    >
                         <div className="float-slow absolute -top-10 right-10 w-40 h-40 rounded-full bg-secondary/25" />
                         <div className="float-slow absolute -bottom-6 left-1/4 w-24 h-24 rounded-full bg-white/10" style={{ animationDelay: "1.5s" }} />
                         <div className="float-slow absolute top-6 left-8 w-10 h-10 rounded-full bg-white/10" style={{ animationDelay: "0.8s" }} />
                    </div>

                    <div className="relative z-10 px-5 md:px-8 pb-6 -mt-14 flex flex-col gap-5">
                         <div className="flex items-end justify-between gap-4 flex-wrap">
                              <div className="flex items-end gap-4 min-w-0">
                                   <div className="w-28 h-28 shrink-0 rounded-full bg-secondary text-secondary-foreground text-5xl font-bold flex items-center justify-center border-4 border-card shadow-lg ring-2 ring-secondary/30 hover:scale-105 transition">
                                        {(view.name.charAt(0) || "?").toUpperCase()}
                                   </div>
                                   <div className="pb-2 min-w-0">
                                        {editing ? (
                                             <input
                                                  className={`${inputCls} text-lg font-semibold`}
                                                  value={draft.name}
                                                  maxLength={80}
                                                  placeholder="Your full name"
                                                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                                             />
                                        ) : (
                                             <p className="text-2xl font-bold truncate">{view.name}</p>
                                        )}
                                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                                             <span className="badge-approved">Supervisor</span>
                                             {headerSub && <span className="text-sm text-muted-foreground">{headerSub}</span>}
                                        </div>
                                   </div>
                              </div>

                              <div className="flex items-center gap-2 pb-2">
                                   {saved && <span className="pop badge-approved">Saved ✓</span>}
                                   {editing ? (
                                        <>
                                             <button onClick={cancel} disabled={saving} className="flex items-center gap-1 px-4 py-2 rounded-lg border border-border text-sm hover:bg-accent transition disabled:opacity-60">
                                                  <X className="w-4 h-4" /> Cancel
                                             </button>
                                             <button onClick={save} disabled={saving} className="flex items-center gap-1 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover transition disabled:opacity-60">
                                                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                                                  {saving ? "Saving..." : "Save"}
                                             </button>
                                        </>
                                   ) : (
                                        <button onClick={startEdit} className="flex items-center gap-1 px-4 py-2 rounded-lg bg-secondary text-secondary-foreground text-sm font-medium hover:scale-105 transition">
                                             <Pencil className="w-4 h-4" /> Edit Profile
                                        </button>
                                   )}
                              </div>
                         </div>

                         {/* Completeness */}
                         <div className="rounded-xl bg-muted p-3">
                              <div className="flex items-center justify-between text-xs mb-2">
                                   <span className="font-medium">Profile completeness</span>
                                   <span className="text-muted-foreground">{completeness}%</span>
                              </div>
                              <div className="h-1.5 rounded-full bg-background overflow-hidden">
                                   <div className="h-full bg-secondary transition-all duration-700" style={{ width: `${completeness}%` }} />
                              </div>
                         </div>

                         {editing && !saveError && (
                              <div className="pop flex items-center gap-2 rounded-lg bg-accent text-primary text-sm px-3 py-2">
                                   <Pencil className="w-4 h-4 shrink-0" />
                                   You are editing your profile. Changes are saved only when you press Save.
                              </div>
                         )}
                         {saveError && (
                              <div role="alert" className="pop flex items-center gap-2 rounded-lg border border-border text-destructive text-sm px-3 py-2">
                                   <AlertCircle className="w-4 h-4 shrink-0" />
                                   {saveError}
                              </div>
                         )}
                    </div>
               </section>

               {/* Highlights */}
               <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="fade-up lift card-surface p-5" style={{ animationDelay: "80ms" }}>
                         <div className="flex items-center justify-between mb-3">
                              <div className="w-10 h-10 rounded-xl bg-accent text-primary flex items-center justify-center">
                                   <Users className="w-5 h-5" />
                              </div>
                              <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Capacity</span>
                         </div>
                         <p className="text-3xl font-bold leading-none">
                              <CountUp to={stats.active} />
                              <span className="text-lg text-muted-foreground font-medium"> / {capacity}</span>
                         </p>
                         <p className="text-xs text-muted-foreground mt-2 mb-3">
                              {slotsLeft} open slot{slotsLeft === 1 ? "" : "s"} for new projects
                         </p>
                         <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                              <div className="h-full bg-secondary transition-all duration-1000" style={{ width: `${usedPct}%` }} />
                         </div>
                    </div>

                    <div className="fade-up lift card-surface p-5" style={{ animationDelay: "160ms" }}>
                         <div className="flex items-center justify-between mb-3">
                              <div className="w-10 h-10 rounded-xl bg-accent text-primary flex items-center justify-center">
                                   <Clock className="w-5 h-5" />
                              </div>
                              <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Pending</span>
                         </div>
                         <p className="text-3xl font-bold leading-none"><CountUp to={stats.pending} /></p>
                         <p className="text-xs text-muted-foreground mt-2">projects awaiting your approval</p>
                    </div>

                    <div className="fade-up lift card-surface p-5" style={{ animationDelay: "240ms" }}>
                         <div className="flex items-center justify-between mb-3">
                              <div className="w-10 h-10 rounded-xl bg-accent text-primary flex items-center justify-center">
                                   <Award className="w-5 h-5" />
                              </div>
                              <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Publications</span>
                         </div>
                         <p className="text-3xl font-bold leading-none"><CountUp to={view.publications.length} /></p>
                         <p className="text-xs text-muted-foreground mt-2">listed (max 30)</p>
                    </div>
               </div>

               {/* Personal & contact */}
               <section className="fade-up card-surface p-5 md:p-6" style={{ animationDelay: "200ms" }}>
                    <SectionHeader icon={UserRound} title="Contact Info" hint={editing ? "Email cannot be changed" : undefined} />
                    <div className="grid sm:grid-cols-2 gap-4">
                         <InfoRow icon={Mail} label="Email">
                              <p className="text-sm font-medium truncate">{view.email}</p>
                         </InfoRow>
                         <TextField icon={Phone} label="Phone" editing={editing} value={view.phone} placeholder="0300-1234567" maxLength={30}
                              onChange={(v) => setDraft({ ...draft, phone: v })} />
                         <TextField icon={MapPin} label="City" editing={editing} value={view.city} placeholder="Karachi" maxLength={60}
                              onChange={(v) => setDraft({ ...draft, city: v })} />
                         <TextField icon={Flag} label="Country" editing={editing} value={view.country} placeholder="Pakistan" maxLength={60}
                              onChange={(v) => setDraft({ ...draft, country: v })} />
                    </div>
               </section>

               {/* Academic details */}
               <section className="fade-up card-surface p-5 md:p-6" style={{ animationDelay: "240ms" }}>
                    <SectionHeader icon={School} title="Academic Details" />
                    <div className="grid sm:grid-cols-2 gap-4">
                         <TextField icon={Building2} label="University" editing={editing} value={view.university}
                              placeholder="University of Karachi" maxLength={120}
                              onChange={(v) => setDraft({ ...draft, university: v })} />
                         <TextField icon={GraduationCap} label="Department" editing={editing} value={view.department}
                              placeholder="Computer Science" maxLength={80}
                              onChange={(v) => setDraft({ ...draft, department: v })} />
                         <TextField icon={BadgeCheck} label="Designation" editing={editing} value={view.designation}
                              placeholder="Assistant Professor" maxLength={80}
                              onChange={(v) => setDraft({ ...draft, designation: v })} />
                         <TextField icon={Hash} label="Employee ID" editing={editing} value={view.employeeId}
                              placeholder="EMP-1042" maxLength={30}
                              onChange={(v) => setDraft({ ...draft, employeeId: v })} />
                    </div>
               </section>

               {/* Supervision */}
               <section className="fade-up card-surface p-5 md:p-6" style={{ animationDelay: "280ms" }}>
                    <SectionHeader icon={Users} title="Supervision" hint={`${view.supervisionDomains.length}/20 domains`} />

                    <div className="mb-5">
                         <InfoRow icon={Users} label="Maximum projects I can supervise">
                              {editing ? (
                                   <input
                                        className={inputCls}
                                        type="number"
                                        inputMode="numeric"
                                        min={1}
                                        max={20}
                                        step={1}
                                        value={draft.maxProjects}
                                        onChange={(e) => setDraft({ ...draft, maxProjects: e.target.value })}
                                   />
                              ) : (
                                   <p className="text-sm font-medium">
                                        {capacity} project{capacity === 1 ? "" : "s"}
                                        <span className="text-muted-foreground font-normal"> · {stats.active} active</span>
                                   </p>
                              )}
                         </InfoRow>
                    </div>

                    <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground mb-3">
                         Domains I supervise
                    </p>
                    <TagEditor
                         items={view.supervisionDomains}
                         editing={editing}
                         max={20}
                         placeholder="e.g. Machine Learning, Web Development"
                         emptyTitle="No supervision domains yet"
                         emptyHint="Click Edit Profile to add the domains students can approach you for."
                         onChange={(next) => setDraft({ ...draft, supervisionDomains: next })}
                    />
               </section>

               {/* Research */}
               <section className="fade-up card-surface p-5 md:p-6" style={{ animationDelay: "320ms" }}>
                    <SectionHeader icon={FlaskConical} title="Research Areas" hint={`${view.researchAreas.length}/20`} />
                    <TagEditor
                         items={view.researchAreas}
                         editing={editing}
                         max={20}
                         placeholder="Add a research area and press Enter"
                         emptyTitle="No research areas yet"
                         emptyHint="Click Edit Profile to list your research interests."
                         onChange={(next) => setDraft({ ...draft, researchAreas: next })}
                    />
               </section>

               {/* Publications */}
               <section className="fade-up card-surface p-5 md:p-6" style={{ animationDelay: "360ms" }}>
                    <SectionHeader icon={FileText} title="Publications" hint={`${view.publications.length}/30`} />

                    {view.publications.length === 0 && !editing && (
                         <div className="rounded-xl border border-dashed border-border p-6 text-center">
                              <p className="text-sm font-medium mb-1">No publications yet</p>
                              <p className="text-sm text-muted-foreground">Click Edit Profile to add papers, one per line.</p>
                         </div>
                    )}

                    {view.publications.length > 0 && (
                         <ol className="flex flex-col gap-2">
                              {view.publications.map((p, i) => (
                                   <li key={p} className="pop flex items-start gap-3 rounded-xl border border-border p-3 text-sm">
                                        <span className="w-6 h-6 shrink-0 rounded-full bg-accent text-primary text-xs font-semibold flex items-center justify-center">
                                             {i + 1}
                                        </span>
                                        <span className="flex-1 min-w-0 break-words">{p}</span>
                                        {editing && (
                                             <button
                                                  onClick={() => setDraft({ ...draft, publications: draft.publications.filter((x) => x !== p) })}
                                                  aria-label="Remove publication"
                                                  className="shrink-0 text-muted-foreground hover:text-foreground transition"
                                             >
                                                  <X className="w-4 h-4" />
                                             </button>
                                        )}
                                   </li>
                              ))}
                         </ol>
                    )}

                    {editing && (
                         <div className="flex gap-2 mt-4">
                              <input
                                   className={inputCls}
                                   placeholder="Paper title, venue, year"
                                   maxLength={300}
                                   value={newPub}
                                   onChange={(e) => setNewPub(e.target.value)}
                                   onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addPublication(); } }}
                              />
                              <button onClick={addPublication} className="flex items-center gap-1 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover transition whitespace-nowrap">
                                   <Plus className="w-4 h-4" /> Add
                              </button>
                         </div>
                    )}
               </section>

               {/* Links */}
               <section className="fade-up card-surface p-5 md:p-6" style={{ animationDelay: "400ms" }}>
                    <SectionHeader icon={Link2} title="Links" />
                    <div className="flex flex-col gap-3">
                         {linkFields.map(({ key, label, placeholder, icon: Icon }) => (
                              <div key={key} className="flex items-center gap-3 rounded-xl border border-border p-3 transition hover:bg-accent/40">
                                   <div className="w-10 h-10 shrink-0 rounded-xl bg-accent text-primary flex items-center justify-center">
                                        <Icon className="w-4 h-4" />
                                   </div>
                                   <div className="flex-1 min-w-0">
                                        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground mb-0.5">{label}</p>
                                        {editing ? (
                                             <input
                                                  className={inputCls}
                                                  value={draft[key]}
                                                  placeholder={placeholder}
                                                  onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                                             />
                                        ) : view[key] ? (
                                             <a
                                                  href={`https://${view[key]}`}
                                                  target="_blank"
                                                  rel="noreferrer noopener"
                                                  className="inline-flex max-w-full items-center gap-1 text-sm font-medium text-secondary hover:underline"
                                             >
                                                  <span className="truncate">{view[key]}</span>
                                                  <ExternalLink className="w-3 h-3 shrink-0" />
                                             </a>
                                        ) : (
                                             <span className="text-sm text-muted-foreground">Not added</span>
                                        )}
                                   </div>
                              </div>
                         ))}
                    </div>
               </section>
          </div>
     );
}