// app/(supervisor)/supervisor/requests/page.tsx
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Inbox, Clock, CheckCircle2, XCircle, ChevronDown, Users } from "lucide-react";
import Badge from "../../../../components/project-dashboard/ui/Badge";
import CountUp from "../../../../components/student/CountUp";
import Loader from "../../../../components/Loader";
import { api } from "../../../../lib/api-client";

type SupStatus = "PENDING" | "ACCEPTED" | "DECLINED";

type TeamRequest = {
  id: string;
  projectId: string;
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

const tabs: { key: SupStatus | "ALL"; label: string }[] = [
  { key: "PENDING", label: "Pending" },
  { key: "ACCEPTED", label: "Accepted" },
  { key: "DECLINED", label: "Declined" },
  { key: "ALL", label: "All" },
];

const badgeFor = (s: SupStatus) =>
  s === "ACCEPTED" ? "approved" : s === "DECLINED" ? "revision" : "pending";
const labelFor = (s: SupStatus) => s.charAt(0) + s.slice(1).toLowerCase();

const inputCls =
  "w-full px-4 py-2.5 border border-border rounded-lg bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring";

function RequestCard({
  r,
  onDecide,
}: {
  r: TeamRequest;
  onDecide: (id: string, s: "ACCEPTED" | "DECLINED", reason: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const decline = async () => {
    if (!reason.trim())
      return setError("Write a short reason so the team can pick another supervisor.");
    setBusy(true);
    try {
      await onDecide(r.id, "DECLINED", reason.trim());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not decline");
      setBusy(false);
    }
  };

  const accept = async () => {
    setBusy(true);
    try {
      await onDecide(r.id, "ACCEPTED", "");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not accept");
      setBusy(false);
    }
  };

  return (
    <li className="pop lift card-surface p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-lg truncate">{r.projectTitle}</h3>
          <p className="text-sm text-muted-foreground">
            {r.teamName} • Lead: {r.lead} • Sent{" "}
            {new Date(r.date).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
            })}
          </p>
        </div>
        <Badge variant={badgeFor(r.status)}>{labelFor(r.status)}</Badge>
      </div>

      <p className="text-sm">{r.description}</p>

      <div className="flex flex-wrap gap-2">
        <span className="px-3 py-1 rounded-full bg-accent text-primary text-xs font-medium">
          {r.domain}
        </span>
        {r.skills.map((s) => (
          <span key={s} className="px-3 py-1 rounded-full bg-muted text-muted-foreground text-xs">
            {s}
          </span>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 text-sm text-secondary font-medium w-fit"
      >
        <Users className="w-4 h-4" /> Team members ({r.members.length})
        <ChevronDown className={`w-4 h-4 transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="fade-up rounded-lg bg-muted p-4 flex flex-col gap-3 text-sm">
          <ul className="grid sm:grid-cols-2 gap-2">
            {r.members.map((m) => (
              <li key={m.name} className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-semibold">
                  {m.name.charAt(0)}
                </span>
                <span>{m.name}</span>
                <span className="text-xs text-muted-foreground">({m.role})</span>
              </li>
            ))}
          </ul>
          {r.message && (
            <p>
              <span className="text-muted-foreground">Message: </span>
              {r.message}
            </p>
          )}
        </div>
      )}

      {r.status === "DECLINED" && r.reason && (
        <p className="text-sm">
          <span className="text-muted-foreground">Your reason: </span>
          {r.reason}
        </p>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}

      {r.status === "PENDING" && !declining && (
        <div className="flex gap-2 justify-end">
          <button
            disabled={busy}
            onClick={() => setDeclining(true)}
            className="px-4 py-2 rounded-lg border border-border text-sm hover:bg-accent transition disabled:opacity-50"
          >
            Decline
          </button>
          <button
            disabled={busy}
            onClick={accept}
            className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover hover:scale-105 transition disabled:opacity-50"
          >
            {busy ? "Saving…" : "Accept team"}
          </button>
        </div>
      )}

      {r.status === "PENDING" && declining && (
        <div className="fade-up flex flex-col gap-3">
          <textarea
            className={inputCls}
            rows={2}
            maxLength={500}
            placeholder="Why are you declining? (the team will see this)"
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setError("");
            }}
          />
          <div className="flex gap-2 justify-end">
            <button
              disabled={busy}
              onClick={() => {
                setDeclining(false);
                setError("");
              }}
              className="px-4 py-2 rounded-lg border border-border text-sm hover:bg-accent transition disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              disabled={busy}
              onClick={decline}
              className="px-4 py-2 rounded-lg bg-destructive text-white text-sm font-medium hover:opacity-90 transition disabled:opacity-50"
            >
              {busy ? "Saving…" : "Confirm decline"}
            </button>
          </div>
        </div>
      )}

      {r.status === "ACCEPTED" && (
        <div className="flex justify-end">
          <Link
            href={`/supervisor/projects/${r.projectId}`}
            className="px-4 py-2 rounded-lg bg-secondary text-secondary-foreground text-sm font-medium hover:scale-105 transition"
          >
            Go to project
          </Link>
        </div>
      )}
    </li>
  );
}

export default function RequestsPage() {
  const [list, setList] = useState<TeamRequest[] | null>(null);
  const [tab, setTab] = useState<SupStatus | "ALL">("PENDING");
  const [notice, setNotice] = useState("");
  const [loadError, setLoadError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const data = await api<TeamRequest[]>("/api/supervisor/requests");
      setList(data);
      setLoadError("");
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Could not load requests");
    }
  }, []);

  useEffect(() => {
    refresh();
    const t = setInterval(() => {
      if (!document.hidden) refresh();
    }, 30_000);
    return () => clearInterval(t);
  }, [refresh]);

  if (!list) {
    if (loadError)
      return (
        <div className="max-w-md mx-auto card-surface p-8 text-center">
          <p className="font-medium">{loadError}</p>
          <button
            onClick={refresh}
            className="mt-3 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm"
          >
            Retry
          </button>
        </div>
      );
    return <Loader fullScreen message="Loading requests..." />;
  }

  const onDecide = async (
    id: string,
    status: "ACCEPTED" | "DECLINED",
    reason: string
  ) => {
    const team = list.find((r) => r.id === id)?.teamName ?? "Team";
    await api(`/api/supervisor/requests/${id}`, "POST", {
      decision: status,
      reason,
    });
    await refresh();
    setNotice(status === "ACCEPTED" ? `You accepted ${team}` : `You declined ${team}`);
    setTimeout(() => setNotice(""), 2600);
  };

  const count = (s: SupStatus) => list.filter((r) => r.status === s).length;
  const shown = tab === "ALL" ? list : list.filter((r) => r.status === tab);

  const stats = [
    { label: "Pending", value: count("PENDING"), icon: Clock },
    { label: "Accepted", value: count("ACCEPTED"), icon: CheckCircle2 },
    { label: "Declined", value: count("DECLINED"), icon: XCircle },
    { label: "Total requests", value: list.length, icon: Inbox },
  ];

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col gap-6">
      <section
        className="fade-up relative overflow-hidden rounded-2xl p-6 md:p-8 text-primary-foreground"
        style={{
          background:
            "linear-gradient(135deg, var(--color-primary), var(--color-primary-hover))",
        }}
      >
        <div className="float-slow absolute -top-10 -right-10 w-48 h-48 rounded-full bg-secondary/20" />
        <div className="relative z-10">
          <p className="text-sm opacity-80">Supervisor</p>
          <h1 className="text-3xl font-bold mb-1">Team requests</h1>
          <p className="text-sm opacity-80">
            Teams that want you as their FYP supervisor. Check the project, then
            accept or decline.
          </p>
        </div>
      </section>

      {notice && (
        <div className="pop fixed top-6 right-6 z-50 bg-primary text-primary-foreground px-5 py-3 rounded-xl shadow-lg text-sm">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon }, i) => (
          <div
            key={label}
            className="fade-up lift card-surface p-4 flex items-center gap-3"
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <div className="w-11 h-11 rounded-xl bg-accent text-primary flex items-center justify-center">
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-bold leading-none">
                <CountUp to={value} />
              </p>
              <p className="text-xs text-muted-foreground mt-1">{label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex bg-muted rounded-lg p-1 text-sm w-fit flex-wrap">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-md transition ${tab === t.key
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground"
              }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <section className="fade-up card-surface p-10 text-center text-sm text-muted-foreground">
          No requests here yet. When a team lead picks you as supervisor, it will
          show up in this list.
        </section>
      ) : (
        <ul className="grid lg:grid-cols-2 gap-5">
          {shown.map((r) => (
            <RequestCard key={r.id} r={r} onDecide={onDecide} />
          ))}
        </ul>
      )}
    </div>
  );
}