// app/components/project-dashboard/tabs/FeedbackTab.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import Badge from "../ui/Badge";
import { Avatar } from "../ui/Avatar";
import { useProjectStore } from "../../../lib/project-store";
import { projectTabHref } from "../../../lib/project-tabs";
import type { ProjectInfo } from "../../../lib/project-store";

const input =
     "w-full rounded-[var(--radius-custom)] border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60";

const btnOutline =
     "rounded-[var(--radius-custom)] border border-border bg-card px-3 py-2 text-sm font-medium hover:bg-accent transition-colors disabled:opacity-50 disabled:cursor-not-allowed";

const btnPrimary =
     "inline-flex items-center justify-center gap-2 rounded-[var(--radius-custom)] bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover transition-colors disabled:opacity-60 disabled:cursor-not-allowed";

function Spinner() {
     return (
          <span
               aria-hidden
               className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
          />
     );
}

export default function FeedbackTab(_props: { project: ProjectInfo }) {
     const { feedback, milestones, milestoneOf, resolveFeedback, replyFeedback, deleteReply } = useProjectStore();
     const [activeId, setActiveId] = useState<string | null>(null);
     const [replying, setReplying] = useState(false);
     const [text, setText] = useState("");
     const [sending, setSending] = useState(false);
     const [resolving, setResolving] = useState(false);
     const [error, setError] = useState("");
     const [confirmReplyId, setConfirmReplyId] = useState<string | null>(null);
     const [deletingId, setDeletingId] = useState<string | null>(null);
     const [deleteError, setDeleteError] = useState("");

     const active = feedback.find((f) => f.id === activeId) ?? feedback[0];
     const mTitle = active ? milestoneOf(active) : undefined;
     const mStatus = milestones.find((m) => m.title === mTitle)?.status;

     const send = async () => {
          if (sending || !text.trim() || !active) return;
          setSending(true);
          setError("");
          try {
               await replyFeedback(active.id, text.trim());
               setText("");
               setReplying(false);
          } catch (e) {
               setError(e instanceof Error ? e.message : "Could not send reply");
          } finally {
               setSending(false);
          }
     };

     const resolve = async () => {
          if (resolving || !active) return;
          setResolving(true);
          try {
               await resolveFeedback(active.id);
          } catch (e) {
               alert(e instanceof Error ? e.message : "Could not resolve feedback");
          } finally {
               setResolving(false);
          }
     };

     // first click arms the button ("Confirm?"), second click deletes
     const removeReply = async (replyId: string) => {
          if (deletingId || !active) return;
          if (confirmReplyId !== replyId) {
               setDeleteError("");
               return setConfirmReplyId(replyId);
          }
          setConfirmReplyId(null);
          setDeletingId(replyId);
          setDeleteError("");
          try {
               await deleteReply(active.id, replyId);
          } catch (e) {
               setDeleteError(e instanceof Error ? e.message : "Could not delete reply");
          } finally {
               setDeletingId(null);
          }
     };

     const selectItem = (id: string) => {
          if (sending || deletingId) return; // don't switch threads mid-request
          setActiveId(id);
          setReplying(false);
          setText("");
          setError("");
          setConfirmReplyId(null);
          setDeleteError("");
     };

     return (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
               {/* List */}
               <ul className="md:col-span-5 space-y-2">
                    {feedback.map((f) => {
                         const isActive = f.id === active?.id;
                         return (
                              <li key={f.id}>
                                   <p className="text-xs text-muted-foreground mb-1">{f.author} · {f.date}</p>
                                   <button
                                        onClick={() => selectItem(f.id)}
                                        className={`w-full text-left card-surface p-4 transition-colors ${isActive ? "bg-accent" : "hover:bg-accent/60"}`}
                                   >
                                        <div className="flex items-center justify-between gap-2">
                                             <p className="text-sm font-medium">{f.author}</p>
                                             {!f.resolved ? <Badge variant="pending">Awaiting</Badge> : <Badge variant="approved">Resolved</Badge>}
                                        </div>
                                        <p className="mt-1 text-xs text-muted-foreground">{f.date}</p>
                                        <p className="mt-2 text-sm line-clamp-2 text-foreground/80">{f.snippet}</p>
                                   </button>
                              </li>
                         );
                    })}
               </ul>

               {/* Detail */}
               <div className="md:col-span-7">
                    {active ? (
                         <div className="card-surface p-5">
                              <header className="flex items-center gap-3 mb-4">
                                   <Avatar initials={active.author.split(" ").map((n) => n[0]).join("")} />
                                   <div>
                                        <p className="text-sm font-semibold">{active.author}</p>
                                        <p className="text-xs text-muted-foreground">{active.date}</p>
                                   </div>
                              </header>

                              <blockquote className="border-l-2 border-primary pl-4 text-sm leading-relaxed text-foreground/90">
                                   {active.body}
                              </blockquote>

                              {mTitle && (
                                   <div className="mt-4 flex flex-wrap items-center gap-3">
                                        <span className="rounded-full border border-border bg-muted px-2.5 py-1 text-xs text-muted-foreground">
                                             Milestone: {mTitle}
                                        </span>
                                        <Link href={projectTabHref("milestones")} className="text-xs font-medium text-secondary hover:underline">
                                             {mStatus === "revision" ? "Fix and resubmit →" : "Open milestones →"}
                                        </Link>
                                   </div>
                              )}

                              {active.replies.length > 0 && (
                                   <ul className="mt-4 space-y-2">
                                        {active.replies.map((r) => (
                                             <li key={r.id} className="rounded-[var(--radius-custom)] bg-muted p-3 text-sm">
                                                  <div className="flex items-start justify-between gap-3">
                                                       <p className="text-xs text-muted-foreground mb-1">{r.mine ? "You" : r.author} · {r.date}</p>
                                                       {r.mine && (
                                                            <button
                                                                 onClick={() => removeReply(r.id)}
                                                                 onBlur={() => setConfirmReplyId((c) => (c === r.id ? null : c))}
                                                                 disabled={deletingId === r.id}
                                                                 aria-busy={deletingId === r.id}
                                                                 aria-label="Delete reply"
                                                                 className={`inline-flex shrink-0 items-center gap-1.5 rounded-[var(--radius-custom)] px-2 py-1 text-xs font-medium transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${confirmReplyId === r.id
                                                                           ? "bg-red-600 text-white hover:bg-red-700"
                                                                           : "border border-border bg-card hover:bg-accent"
                                                                      }`}
                                                            >
                                                                 {deletingId === r.id && <Spinner />}
                                                                 {deletingId === r.id ? "Deleting..." : confirmReplyId === r.id ? "Confirm?" : "Delete"}
                                                            </button>
                                                       )}
                                                  </div>
                                                  {r.text}
                                             </li>
                                        ))}
                                   </ul>
                              )}
                              {deleteError && <p role="alert" className="mt-2 text-xs text-red-600">{deleteError}</p>}

                              {replying && (
                                   <div className="mt-4 space-y-2">
                                        <textarea
                                             className={input}
                                             rows={3}
                                             placeholder="Write your reply"
                                             value={text}
                                             disabled={sending}
                                             onChange={(e) => setText(e.target.value)}
                                        />
                                        {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
                                        <div className="flex justify-end gap-2">
                                             <button onClick={() => { setReplying(false); setError(""); }} disabled={sending} className={btnOutline}>
                                                  Cancel
                                             </button>
                                             <button onClick={send} disabled={sending || !text.trim()} aria-busy={sending} className={btnPrimary}>
                                                  {sending && <Spinner />}
                                                  {sending ? "Sending..." : "Send reply"}
                                             </button>
                                        </div>
                                   </div>
                              )}

                              {!replying && (
                                   <div className="mt-6 flex justify-end gap-2">
                                        <button onClick={() => setReplying(true)} className={btnOutline}>
                                             Reply
                                        </button>
                                        {!active.resolved && (
                                             <button onClick={resolve} disabled={resolving} aria-busy={resolving} className={btnPrimary}>
                                                  {resolving && <Spinner />}
                                                  {resolving ? "Resolving..." : "Mark as resolved"}
                                             </button>
                                        )}
                                   </div>
                              )}
                         </div>
                    ) : (
                         <div className="card-surface p-6 text-sm text-muted-foreground">
                              No feedback yet. It appears here after your supervisor reviews a submission.
                         </div>
                    )}
               </div>
          </div>
     );
}