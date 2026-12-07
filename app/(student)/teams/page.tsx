"use client";

import { useCallback, useEffect, useState } from "react";
import { Search, Users, X, Send, Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useStage } from "../../../lib/stage";
import { api } from "../../../lib/api-client";

type Team = {
  id: string;
  name: string;
  project: string;
  description: string;
  lead: string;
  members: string[];
  maxMembers: number;
  skills: string[];
};
type TeamsRes = { teams: Team[]; requestedTeamIds: string[]; me: { teamId: string | null; role: "lead" | "member" | null } };

const skillOptions = ["React", "Next.js", "Node.js", "MongoDB", "Python", "Java", "Flutter", "UI Design", "Tailwind CSS", "SQL", "Git", "Figma"];

const inputCls =
  "w-full px-4 py-2.5 border border-border rounded-lg bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring";

export default function FindTeamsPage() {
  const router = useRouter();
  const { stage, ready, refresh } = useStage();

  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [skill, setSkill] = useState("all");
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [requested, setRequested] = useState<string[]>([]);
  const [selected, setSelected] = useState<Team | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  // create-team popup
  const [createOpen, setCreateOpen] = useState(false);
  const [cName, setCName] = useState("");
  const [cDesc, setCDesc] = useState("");
  const [cSize, setCSize] = useState(4);
  const [cSkills, setCSkills] = useState<string[]>([]);

  const say = useCallback((msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3000);
  }, []);

  const load = useCallback(async () => {
    try {
      const r = await api<TeamsRes>("/api/teams");
      setTeams(r.teams);
      setRequested(r.requestedTeamIds);
      if (r.me.teamId) {
        refresh(); // the stage effect below redirects once the new stage arrives
      }
    } catch (e) {
      say(e instanceof Error ? e.message : "Could not load teams");
    } finally {
      setLoading(false);
    }
  }, [say, refresh]);

  useEffect(() => {
    if (ready && stage < 2) load();
  }, [ready, stage, load]);

  // go to My Team as soon as the stage changes (for example when a lead accepts you)
  useEffect(() => {
    if (ready && stage >= 2) router.replace("/my-team");
  }, [ready, stage, router]);

  // while a request is waiting, check every 10 seconds if the lead accepted
  useEffect(() => {
    if (requested.length === 0) return;
    const t = setInterval(() => { refresh(); }, 10_000);
    return () => clearInterval(t);
  }, [requested.length, refresh]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setSelected(null); setCreateOpen(false); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const joinTeam = async (t: Team) => {
    if (busy || requested.length > 0) return;
    setBusy(`join-${t.id}`);
    try {
      await api(`/api/teams/${t.id}/join-requests`, "POST", {});
      setRequested([t.id]);
      setSelected(null);
      say(`Request sent to ${t.name}. Wait for the team lead to accept.`);
    } catch (e) {
      say(e instanceof Error ? e.message : "Could not send the request");
    } finally {
      setBusy(null);
    }
  };

  const cancelRequest = async (t: Team) => {
    if (busy) return;
    setBusy(`join-${t.id}`);
    try {
      await api(`/api/teams/${t.id}/join-requests`, "DELETE");
      setRequested((r) => r.filter((x) => x !== t.id));
      say("Request cancelled");
    } catch (e) {
      say(e instanceof Error ? e.message : "Could not cancel the request");
    } finally {
      setBusy(null);
    }
  };

  const createTeam = async () => {
    if (busy) return;
    if (cName.trim().length < 2) return say("Team name is too short");
    setBusy("create");
    try {
      await api("/api/teams", "POST", {
        name: cName.trim(),
        description: cDesc.trim() || undefined,
        skills: cSkills,
        maxSize: cSize,
      });
      await refresh();
      router.push("/my-team");
    } catch (e) {
      say(e instanceof Error ? e.message : "Could not create the team");
      setBusy(null);
    }
  };

  const toggleSkill = (s: string) =>
    setCSkills((p) => (p.includes(s) ? p.filter((x) => x !== s) : [...p, s]));

  const allSkills = Array.from(new Set(teams.flatMap((t) => t.skills))).sort();
  const q = query.trim().toLowerCase();
  const filtered = teams.filter((t) => {
    const text = `${t.name} ${t.project} ${t.skills.join(" ")}`.toLowerCase();
    return (
      (!q || text.includes(q)) &&
      (skill === "all" || t.skills.includes(skill)) &&
      (!onlyOpen || t.members.length < t.maxMembers)
    );
  });

  const clearFilters = () => { setQuery(""); setSkill("all"); setOnlyOpen(false); };

  const RequestButton = ({ team, full }: { team: Team; full?: boolean }) => {
    const isFull = team.members.length >= team.maxMembers;
    const sent = requested.includes(team.id);
    const locked = requested.length > 0 && !sent;
    const working = busy === `join-${team.id}`;
    if (sent)
      return (
        <button
          onClick={() => cancelRequest(team)}
          disabled={working}
          className={`flex items-center justify-center gap-2 whitespace-nowrap px-3 py-2 rounded-lg text-sm font-medium border border-border hover:bg-accent transition disabled:opacity-50 ${full ? "w-full" : ""}`}
        >
          <Check className="w-4 h-4" /> {working ? "Cancelling..." : "Waiting · Cancel"}
        </button>
      );
    if (isFull)
      return (
        <button disabled className={`px-4 py-2 rounded-lg text-sm bg-muted text-muted-foreground cursor-not-allowed ${full ? "w-full" : ""}`}>
          Team Full
        </button>
      );
    return (
      <button
        onClick={() => joinTeam(team)}
        disabled={locked || working}
        className={`flex items-center justify-center gap-2 whitespace-nowrap px-3 py-2 rounded-lg text-sm font-medium transition ${full ? "w-full" : ""} ${locked
            ? "bg-muted text-muted-foreground cursor-not-allowed"
            : "bg-primary text-primary-foreground hover:scale-105"
          } disabled:opacity-60`}
      >
        <Send className="w-4 h-4" /> {working ? "Sending..." : "Join Team"}
      </button>
    );
  };

  if (!ready || stage >= 2) return null;

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-6">
      {/* Header */}
      <section
        className="fade-up relative overflow-hidden rounded-2xl p-6 md:p-8 text-primary-foreground flex items-center justify-between gap-4 flex-wrap"
        style={{ background: "linear-gradient(135deg, var(--color-primary), var(--color-primary-hover))" }}
      >
        <div className="float-slow absolute -top-10 -right-8 w-40 h-40 rounded-full bg-secondary/20" />
        <div className="relative z-10">
          <h1 className="text-3xl font-bold mb-1">Find Teams</h1>
          <p className="text-sm opacity-80">Join a team, or create your own and become the Team Lead.</p>
        </div>
        <div className="relative z-10 text-right">
          <p className="text-sm opacity-80 mb-2">
            <span className="text-2xl font-bold text-secondary">{requested.length}</span> request{requested.length === 1 ? "" : "s"} waiting
          </p>
          <button
            onClick={() => setCreateOpen(true)}
            disabled={requested.length > 0}
            title={requested.length > 0 ? "Cancel your join request first" : ""}
            className="px-4 py-2 rounded-lg bg-secondary text-secondary-foreground text-sm font-medium hover:scale-105 transition disabled:opacity-50 disabled:hover:scale-100"
          >
            Create my own team
          </button>
        </div>
      </section>

      {notice && (
        <div className="pop fixed top-6 right-6 z-50 bg-primary text-primary-foreground px-5 py-3 rounded-xl shadow-lg text-sm">
          {notice}
        </div>
      )}

      {/* Filters */}
      <section className="fade-up card-surface p-4 flex flex-wrap items-center gap-3" style={{ animationDelay: "80ms" }}>
        <div className="flex items-center gap-2 flex-1 min-w-56 px-3 border border-border rounded-lg bg-background focus-within:ring-2 focus-within:ring-ring">
          <Search className="w-4 h-4 shrink-0 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by team, project or skill"
            className="w-full py-2 bg-transparent text-sm outline-none"
          />
        </div>
        <select
          value={skill}
          onChange={(e) => setSkill(e.target.value)}
          className="px-3 py-2 border border-border rounded-lg bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="all">All skills</option>
          {allSkills.map((s) => (<option key={s} value={s}>{s}</option>))}
        </select>
        <button
          onClick={() => setOnlyOpen(!onlyOpen)}
          className={`px-4 py-2 rounded-lg text-sm transition ${onlyOpen ? "bg-primary text-primary-foreground" : "border border-border hover:bg-accent"}`}
        >
          Open spots only
        </button>
      </section>

      {/* Results */}
      {loading ? (
        <section className="card-surface p-10 text-center text-sm text-muted-foreground">Loading teams...</section>
      ) : filtered.length === 0 ? (
        <section className="card-surface p-10 text-center pop">
          <p className="font-medium mb-1">{teams.length === 0 ? "No teams yet" : "No teams match your search"}</p>
          <p className="text-sm text-muted-foreground mb-4">
            {teams.length === 0 ? "Be the first. Create a team and become the Team Lead." : "Try a different word or clear the filters."}
          </p>
          {teams.length === 0 ? (
            <button onClick={() => setCreateOpen(true)} className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm">Create my own team</button>
          ) : (
            <button onClick={clearFilters} className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm">Clear filters</button>
          )}
        </section>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((team, i) => {
            const spots = team.maxMembers - team.members.length;
            return (
              <article key={team.id} className="fade-up lift card-surface p-5 flex flex-col gap-4" style={{ animationDelay: `${i * 70}ms` }}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-semibold">{team.name}</h2>
                    <p className="text-sm text-muted-foreground">{team.project}</p>
                  </div>
                  <span className={`whitespace-nowrap ${spots > 0 ? "badge-approved" : "badge-revision"}`}>
                    {spots > 0 ? `${spots} spot${spots > 1 ? "s" : ""} left` : "Full"}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex -space-x-2">
                    {team.members.map((m, idx) => (
                      <div key={`${m}-${idx}`} title={m} className="w-8 h-8 rounded-full bg-primary text-primary-foreground text-xs font-semibold flex items-center justify-center border-2 border-card hover:-translate-y-1 transition">
                        {m.charAt(0)}
                      </div>
                    ))}
                  </div>
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Users className="w-3 h-3" />{team.members.length}/{team.maxMembers}
                  </span>
                </div>

                <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                  <div className="h-full bg-secondary transition-all duration-700" style={{ width: `${(team.members.length / team.maxMembers) * 100}%` }} />
                </div>

                <div className="flex flex-wrap gap-2">
                  {team.skills.map((s) => (<span key={s} className="text-xs px-2 py-1 rounded-full bg-accent text-primary">{s}</span>))}
                </div>

                <div className="flex gap-2 mt-auto">
                  <button onClick={() => setSelected(team)} className="flex-1 px-4 py-2 rounded-lg border border-border text-sm hover:bg-accent transition">View Details</button>
                  <div className="flex-1"><RequestButton team={team} full /></div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Details popup */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setSelected(null)}>
          <div className="pop card-surface w-full max-w-lg p-6 relative max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setSelected(null)} aria-label="Close" className="absolute top-4 right-4 text-muted-foreground hover:text-foreground transition">
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-semibold">{selected.name}</h2>
            <p className="text-secondary font-medium mb-3">{selected.project}</p>
            <p className="text-sm text-muted-foreground mb-4">{selected.description || "No description yet."}</p>

            <p className="text-xs text-muted-foreground mb-2">Members ({selected.members.length}/{selected.maxMembers})</p>
            <ul className="flex flex-col gap-2 mb-4">
              {selected.members.map((m, idx) => (
                <li key={`${m}-${idx}`} className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-full bg-primary text-primary-foreground text-sm font-semibold flex items-center justify-center ${m === selected.lead ? "ring-2 ring-secondary" : ""}`}>{m.charAt(0)}</div>
                  <div>
                    <p className="text-sm font-medium">{m}</p>
                    <p className="text-xs text-muted-foreground">{m === selected.lead ? "Team Lead" : "Member"}</p>
                  </div>
                </li>
              ))}
            </ul>

            <p className="text-xs text-muted-foreground mb-2">Skills they use</p>
            <div className="flex flex-wrap gap-2 mb-5">
              {selected.skills.length === 0 && <span className="text-xs text-muted-foreground">Not added yet</span>}
              {selected.skills.map((s) => (<span key={s} className="text-xs px-2 py-1 rounded-full bg-accent text-primary">{s}</span>))}
            </div>
            <RequestButton team={selected} full />
          </div>
        </div>
      )}

      {/* Create team popup */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setCreateOpen(false)}>
          <div className="pop card-surface w-full max-w-lg p-6 relative max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setCreateOpen(false)} aria-label="Close" className="absolute top-4 right-4 text-muted-foreground hover:text-foreground transition">
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-semibold mb-1">Create your team</h2>
            <p className="text-sm text-muted-foreground mb-5">You will become the Team Lead. You can accept members and pick a supervisor after this.</p>

            <div className="flex flex-col gap-4">
              <div>
                <label className="text-sm font-medium mb-1.5 block">Team name <span className="text-red-600">*</span></label>
                <input className={inputCls} placeholder="e.g. Team Alpha" value={cName} onChange={(e) => setCName(e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Short description</label>
                <textarea rows={3} className={inputCls} placeholder="What will your team build?" value={cDesc} onChange={(e) => setCDesc(e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Team size</label>
                <select className={inputCls} value={cSize} onChange={(e) => setCSize(Number(e.target.value))}>
                  <option value={4}>4 members</option>
                  <option value={5}>5 members</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Skills your team uses</label>
                <div className="flex flex-wrap gap-2">
                  {skillOptions.map((s) => {
                    const on = cSkills.includes(s);
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => toggleSkill(s)}
                        className={`px-3 py-1 rounded-full text-xs transition ${on ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-accent"}`}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>
              <button
                onClick={createTeam}
                disabled={busy === "create"}
                className="px-4 py-2.5 rounded-lg bg-secondary text-secondary-foreground text-sm font-medium hover:scale-105 transition disabled:opacity-60"
              >
                {busy === "create" ? "Creating..." : "Create team"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}