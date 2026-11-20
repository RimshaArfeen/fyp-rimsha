
// components/profile/ProfileParts.tsx
"use client";

import { useState, type ReactNode, type KeyboardEvent } from "react";
import type { LucideIcon } from "lucide-react";
import { Plus, X } from "lucide-react";

export const inputCls =
     "w-full px-3 py-2 border border-border rounded-lg bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring";

export function SectionHeader({ icon: Icon, title, hint }: { icon: LucideIcon; title: string; hint?: string }) {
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

export function InfoRow({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: ReactNode }) {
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

export function TextField({
     icon, label, editing, value, onChange, placeholder, maxLength,
}: {
     icon: LucideIcon; label: string; editing: boolean; value: string;
     onChange: (v: string) => void; placeholder?: string; maxLength?: number;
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

/** Add/remove list of short strings. "chips" for tags, "list" for longer lines like publications. */
export function TagEditor({
     items, editing, onChange, max, maxLen = 50, placeholder, emptyText, variant = "chips",
}: {
     items: string[]; editing: boolean; onChange: (next: string[]) => void;
     max: number; maxLen?: number; placeholder: string; emptyText: string;
     variant?: "chips" | "list";
}) {
     const [text, setText] = useState("");

     const add = () => {
          const s = text.trim();
          setText("");
          if (!s || items.length >= max) return;
          if (items.some((x) => x.toLowerCase() === s.toLowerCase())) return;
          onChange([...items, s]);
     };
     const remove = (s: string) => onChange(items.filter((x) => x !== s));
     const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
          if (e.key === "Enter") { e.preventDefault(); add(); }
     };

     return (
          <div>
               {items.length === 0 && !editing && (
                    <div className="rounded-xl border border-dashed border-border p-6 text-center">
                         <p className="text-sm text-muted-foreground">{emptyText}</p>
                    </div>
               )}

               {items.length > 0 && variant === "chips" && (
                    <div className="flex flex-wrap gap-2">
                         {items.map((s) => (
                              <span key={s} className="pop badge-approved flex items-center gap-1.5">
                                   {s}
                                   {editing && (
                                        <button onClick={() => remove(s)} aria-label={`Remove ${s}`} className="rounded-full hover:bg-black/10 p-0.5 transition">
                                             <X className="w-3 h-3" />
                                        </button>
                                   )}
                              </span>
                         ))}
                    </div>
               )}

               {items.length > 0 && variant === "list" && (
                    <ul className="flex flex-col gap-2">
                         {items.map((s, i) => (
                              <li key={s} className="pop flex items-start gap-3 rounded-xl border border-border p-3 hover:bg-accent/40 transition">
                                   <span className="w-6 h-6 shrink-0 rounded-full bg-accent text-primary text-xs font-semibold flex items-center justify-center">
                                        {i + 1}
                                   </span>
                                   <p className="flex-1 text-sm leading-relaxed">{s}</p>
                                   {editing && (
                                        <button onClick={() => remove(s)} aria-label="Remove" className="rounded-full hover:bg-accent p-1 transition">
                                             <X className="w-4 h-4" />
                                        </button>
                                   )}
                              </li>
                         ))}
                    </ul>
               )}

               {editing && (
                    <div className="flex gap-2 mt-4">
                         <input
                              className={inputCls}
                              placeholder={placeholder}
                              maxLength={maxLen}
                              value={text}
                              onChange={(e) => setText(e.target.value)}
                              onKeyDown={onKey}
                         />
                         <button
                              onClick={add}
                              disabled={items.length >= max}
                              className="flex items-center gap-1 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-hover transition whitespace-nowrap disabled:opacity-50"
                         >
                              <Plus className="w-4 h-4" /> Add
                         </button>
                    </div>
               )}
          </div>
     );
}