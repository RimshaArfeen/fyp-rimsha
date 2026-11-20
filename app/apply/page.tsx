"use client";

import "../../components/student/student-animations.css";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, AlertCircle, Lock, GraduationCap, Users, Eye, EyeOff } from "lucide-react";
import { readCycle, addApplication, markAppliedEmail, Cycle } from "../../lib/fyp-cycle";

const domains = ["Web Development", "Mobile Apps", "AI / Machine Learning", "Data Science", "Cybersecurity", "IoT / Embedded", "Game Development", "Cloud / DevOps"];
const skillList = ["React", "Next.js", "Node.js", "MongoDB", "Python", "Java", "Flutter", "UI Design", "Tailwind CSS", "SQL", "Git", "Figma"];

type Form = {
  name: string; id: string; program: string; semester: string; cgpa: string; contact: string;
  skills: string[]; domains: string[]; idea: string; ideaDesc: string; hasTeam: string;
  department: string; designation: string; research: string; slots: string; notes: string; confirm: boolean;
};

const empty: Form = {
  name: "", id: "", program: "BS Computer Science", semester: "7", cgpa: "", contact: "",
  skills: [], domains: [], idea: "", ideaDesc: "", hasTeam: "no",
  department: "Computer Science", designation: "Lecturer", research: "", slots: "3", notes: "", confirm: false,
};

function Field({ label, required, error, children }: { label: string; required?: boolean; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-sm font-medium mb-1.5 block">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </label>
      {children}
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  );
}

function Chips({ options, value, onToggle }: { options: string[]; value: string[]; onToggle: (o: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value.includes(o);
        return (
          <button
            key={o}
            type="button"
            onClick={() => onToggle(o)}
            className={`px-4 py-1.5 rounded-full text-sm transition ${on ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-accent"}`}
          >
            {o}
          </button>
        );
      })}
    </div>
  );
}

function Section({ title, hint, delay, children }: { title: string; hint?: string; delay: number; children: React.ReactNode }) {
  return (
    <section className="fade-up card-surface p-6 md:p-8 flex flex-col gap-5" style={{ animationDelay: `${delay}ms` }}>
      <div>
        <h2 className="font-semibold text-lg">{title}</h2>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-background py-10 px-4">
      <div className="max-w-3xl mx-auto flex flex-col gap-6">{children}</div>
    </main>
  );
}

export default function ApplyPage() {
  const router = useRouter();
  const [loaded, setLoaded] = useState(false);
  const [cycle, setCycle] = useState<Cycle | null>(null);
  const [role, setRole] = useState<"student" | "teacher">("student");
  const [f, setF] = useState<Form>(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [step, setStep] = useState<"form" | "account">("form");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [accError, setAccError] = useState("");
  const [busy, setBusy] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCycle(readCycle());
    if (new URLSearchParams(window.location.search).get("role") === "teacher") setRole("teacher");
    setLoaded(true);
  }, []);

  const clearError = (key: string) =>
    setErrors((p) => {
      if (!(key in p)) return p;
      const n = { ...p };
      delete n[key];
      return n;
    });
  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setF((p) => ({ ...p, [key]: value }));
    clearError(key);
  };
  const toggle = (key: "skills" | "domains", o: string) => {
    setF((p) => ({ ...p, [key]: p[key].includes(o) ? p[key].filter((x) => x !== o) : [...p[key], o] }));
    clearError(key);
  };

  const inputCls = (err?: string) =>
    `w-full px-4 py-2.5 border rounded-lg bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring ${err ? "border-red-500" : "border-border"}`;

  const validate = () => {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 3) e.name = "Enter your full name";
    if (!f.id.trim()) e.id = role === "student" ? "Enter your registration number" : "Enter your employee ID";
    if (f.domains.length === 0) e.domains = "Pick at least one area";
    if (f.contact.trim() && !/^[0-9+\-\s]{7,15}$/.test(f.contact.trim())) e.contact = "Enter a valid phone number";
    if (role === "student") {
      const g = Number(f.cgpa);
      if (!f.cgpa || Number.isNaN(g) || g < 0 || g > 4) e.cgpa = "Enter a CGPA between 0 and 4";
      if (f.skills.length === 0) e.skills = "Pick at least one skill";
    }
    if (!f.confirm) e.confirm = "Please confirm before submitting";
    return e;
  };

  // Saves the application for the coordinator. Called ONLY after the login is created.
  const saveApplication = () => {
    const detail =
      role === "student"
        ? `${f.id.trim()} • ${f.skills.slice(0, 2).join(", ")}`
        : `${f.domains.slice(0, 2).join(", ")} • ${f.slots} team slots`;
    addApplication({
      id: Date.now(),
      name: f.name.trim(),
      role,
      detail,
      date: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
    });
    if (role === "student") {
      try { localStorage.setItem("pulse-stage", "1"); } catch { }
    }
  };

  // Step 1: check the form, then show the "create your login" step
  const submit = () => {
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) {
      topRef.current?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    setStep("account");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Step 2: create the login, save the application, go to the login page
  const createLogin = async () => {
    if (busy) return;
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setAccError("Enter a valid email");
    if (password.length < 8) return setAccError("Password must be at least 8 characters");
    if (password !== confirmPw) return setAccError("Passwords do not match");
    setBusy(true);
    setAccError("");
    try {
      // TODO (backend friend): send the full form details here too, so the application is saved in the database.
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: f.name.trim(), email: email.trim(), password, role }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAccError(data.error ?? "Could not create your login");
        return;
      }
      markAppliedEmail(email);
      saveApplication();
      router.push("/login");
    } catch {
      setAccError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const switchRole = (r: "student" | "teacher") => {
    setRole(r);
    setErrors({});
  };

  if (!loaded) return null;

  if (!cycle || (cycle.phase >= 1 && step === "form")) {
    const closed = !!cycle;
    return (
      <Shell>
        <section className="pop card-surface p-10 text-center">
          <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-accent text-primary flex items-center justify-center"><Lock className="w-6 h-6" /></div>
          <h1 className="text-xl font-semibold mb-2">{closed ? `${cycle.name} applications are closed` : "Applications are not open yet"}</h1>
          <p className="text-sm text-muted-foreground mb-6">
            {closed ? "The coordinator has moved on to the next phase." : "The FYP coordinator has not started the cycle yet. Please check back later."}
          </p>
          <div className="flex justify-center gap-3 flex-wrap">
            <Link href="/login" className="px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm">Back to login</Link>
            <Link href="/coordinator" className="px-5 py-2.5 rounded-lg border border-border text-sm hover:bg-accent transition">Coordinator: manage cycle</Link>
          </div>
        </section>
      </Shell>
    );
  }

  if (step === "account") {
    return (
      <Shell>
        <section className="pop card-surface p-8 md:p-10 flex flex-col gap-5">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-primary text-primary-foreground flex items-center justify-center"><CheckCircle2 className="w-8 h-8" /></div>
            <h1 className="text-2xl font-semibold mb-1">Almost done</h1>
            <p className="text-sm text-muted-foreground">
              Thanks {f.name.split(" ")[0]}. Last step: create your login. Your application is sent when you finish.
            </p>
          </div>

          {accError && (
            <div role="alert" className="flex items-center gap-3 rounded-xl border border-red-500 bg-red-50 text-red-700 px-5 py-3 text-sm">
              <AlertCircle className="w-5 h-5 shrink-0" /> {accError}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-5">
            <Field label="University email" required>
              <input type="email" className={inputCls()} placeholder="name@university.edu.pk" value={email} onChange={(e) => { setEmail(e.target.value); setAccError(""); }} />
            </Field>
            <div className="hidden sm:block" />
            <Field label="Password" required>
              <div className="relative">
                <input type={showPw ? "text" : "password"} className={inputCls() + " pr-11"} placeholder="At least 8 characters" value={password} onChange={(e) => { setPassword(e.target.value); setAccError(""); }} />
                <button type="button" onClick={() => setShowPw(!showPw)} aria-label="Show or hide password" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </Field>
            <Field label="Confirm password" required>
              <input type={showPw ? "text" : "password"} className={inputCls()} placeholder="Type it again" value={confirmPw} onChange={(e) => { setConfirmPw(e.target.value); setAccError(""); }} />
            </Field>
          </div>

          <div className="flex gap-3 flex-wrap">
            <button onClick={createLogin} disabled={busy} className="px-6 py-3 rounded-lg bg-secondary text-secondary-foreground text-sm font-medium hover:scale-105 transition disabled:opacity-60 disabled:cursor-not-allowed">
              {busy ? "Creating login..." : "Create login and continue to sign in"}
            </button>
            <button onClick={() => setStep("form")} disabled={busy} className="px-6 py-3 rounded-lg border border-border text-sm hover:bg-accent transition disabled:opacity-60">
              Back to form
            </button>
          </div>
        </section>
      </Shell>
    );
  }

  const errorCount = Object.keys(errors).length;

  return (
    <Shell>
      <div ref={topRef} />
      <section className="fade-up card-surface overflow-hidden">
        <div className="h-3 bg-secondary" />
        <div className="p-6 md:p-8">
          <h1 className="text-2xl font-bold mb-1">{cycle.name} Application Form</h1>
          <p className="text-sm text-muted-foreground mb-5">
            Fill this form once to take part. Deadline: {new Date(cycle.deadline).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}. Fields marked <span className="text-red-600">*</span> are required.
          </p>
          <div className="flex bg-muted rounded-lg p-1 text-sm w-fit">
            {([["student", "I am a Student", GraduationCap], ["teacher", "I am a Teacher", Users]] as const).map(([r, label, Icon]) => (
              <button key={r} onClick={() => switchRole(r)} className={`flex items-center gap-2 px-4 py-2 rounded-md transition ${role === r ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
                <Icon className="w-4 h-4" /> {label}
              </button>
            ))}
          </div>
          <p className="text-sm text-muted-foreground mt-4">
            Already have an account? <Link href="/login" className="text-secondary font-medium">Sign in</Link>
          </p>
        </div>
      </section>

      {errorCount > 0 && (
        <div className="pop flex items-center gap-3 rounded-xl border border-red-500 bg-red-50 text-red-700 px-5 py-3 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" /> Please fix the {errorCount} highlighted field{errorCount > 1 ? "s" : ""} below.
        </div>
      )}

      {role === "student" ? (
        <>
          <Section title="Basic information" delay={80}>
            <div className="grid sm:grid-cols-2 gap-5">
              <Field label="Full name" required error={errors.name}><input className={inputCls(errors.name)} value={f.name} onChange={(e) => set("name", e.target.value)} /></Field>
              <Field label="Registration number" required error={errors.id}><input className={inputCls(errors.id)} placeholder="CS-2022-014" value={f.id} onChange={(e) => set("id", e.target.value)} /></Field>
              <Field label="Program"><select className={inputCls()} value={f.program} onChange={(e) => set("program", e.target.value)}><option>BS Computer Science</option><option>BS Software Engineering</option><option>BS Information Technology</option></select></Field>
              <Field label="Semester"><select className={inputCls()} value={f.semester} onChange={(e) => set("semester", e.target.value)}><option value="7">7th</option><option value="8">8th</option></select></Field>
              <Field label="CGPA" required error={errors.cgpa}><input type="number" step="0.01" min="0" max="4" className={inputCls(errors.cgpa)} placeholder="3.45" value={f.cgpa} onChange={(e) => set("cgpa", e.target.value)} /></Field>
              <Field label="Contact number" error={errors.contact}><input className={inputCls(errors.contact)} placeholder="0300-1234567" value={f.contact} onChange={(e) => set("contact", e.target.value)} /></Field>
            </div>
          </Section>
          <Section title="Skills and interests" hint="Teammates and supervisors will see these." delay={160}>
            <Field label="Your skills" required error={errors.skills}><Chips options={skillList} value={f.skills} onToggle={(o) => toggle("skills", o)} /></Field>
            <Field label="Project areas you are interested in" required error={errors.domains}><Chips options={domains} value={f.domains} onToggle={(o) => toggle("domains", o)} /></Field>
          </Section>
          <Section title="Project idea and team" hint="You can leave the idea empty and decide later." delay={240}>
            <Field label="Project idea title"><input className={inputCls()} value={f.idea} onChange={(e) => set("idea", e.target.value)} /></Field>
            <Field label="Short description"><textarea rows={3} className={inputCls()} value={f.ideaDesc} onChange={(e) => set("ideaDesc", e.target.value)} /></Field>
            <Field label="Do you already have teammates?">
              <div className="flex gap-3 flex-wrap">
                {[["yes", "Yes, I have teammates"], ["no", "No, I will find a team"]].map(([v, l]) => (
                  <button key={v} type="button" onClick={() => set("hasTeam", v)} className={`px-4 py-2 rounded-lg border text-sm transition ${f.hasTeam === v ? "border-secondary bg-accent font-medium" : "border-border"}`}>{l}</button>
                ))}
              </div>
            </Field>
          </Section>
        </>
      ) : (
        <>
          <Section title="Basic information" delay={80}>
            <div className="grid sm:grid-cols-2 gap-5">
              <Field label="Full name" required error={errors.name}><input className={inputCls(errors.name)} value={f.name} onChange={(e) => set("name", e.target.value)} /></Field>
              <Field label="Employee ID" required error={errors.id}><input className={inputCls(errors.id)} value={f.id} onChange={(e) => set("id", e.target.value)} /></Field>
              <Field label="Department"><select className={inputCls()} value={f.department} onChange={(e) => set("department", e.target.value)}><option>Computer Science</option><option>Software Engineering</option><option>Information Technology</option></select></Field>
              <Field label="Designation"><select className={inputCls()} value={f.designation} onChange={(e) => set("designation", e.target.value)}><option>Lecturer</option><option>Assistant Professor</option><option>Associate Professor</option><option>Professor</option></select></Field>
              <Field label="Contact number" error={errors.contact}><input className={inputCls(errors.contact)} value={f.contact} onChange={(e) => set("contact", e.target.value)} /></Field>
            </div>
          </Section>
          <Section title="Expertise" hint="Students pick supervisors using these." delay={160}>
            <Field label="Areas you can supervise" required error={errors.domains}><Chips options={domains} value={f.domains} onToggle={(o) => toggle("domains", o)} /></Field>
            <Field label="Research areas"><input className={inputCls()} placeholder="e.g. NLP, distributed systems" value={f.research} onChange={(e) => set("research", e.target.value)} /></Field>
          </Section>
          <Section title="Supervision capacity" delay={240}>
            <Field label="How many teams can you supervise?"><select className={inputCls()} value={f.slots} onChange={(e) => set("slots", e.target.value)}>{["1", "2", "3", "4", "5"].map((n) => <option key={n}>{n}</option>)}</select></Field>
            <Field label="Availability notes"><textarea rows={3} className={inputCls()} value={f.notes} onChange={(e) => set("notes", e.target.value)} /></Field>
          </Section>
        </>
      )}

      <section className="fade-up card-surface p-6 md:p-8 flex flex-col gap-4" style={{ animationDelay: "320ms" }}>
        <label className="flex items-start gap-3 text-sm cursor-pointer">
          <input type="checkbox" className="mt-1 w-4 h-4" checked={f.confirm} onChange={(e) => set("confirm", e.target.checked)} />
          I confirm that the information above is correct.
        </label>
        {errors.confirm && <p className="text-xs text-red-600 -mt-2">{errors.confirm}</p>}
        <div className="flex gap-3 flex-wrap">
          <button onClick={submit} className="px-6 py-3 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover hover:scale-105 transition">Continue</button>
          <button onClick={() => { setF(empty); setErrors({}); }} className="px-6 py-3 rounded-lg border border-border text-sm hover:bg-accent transition">Clear form</button>
        </div>
      </section>
    </Shell>
  );
}