"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";

export type DialogTone = "default" | "success" | "danger" | "warning";

// Colors come only from the existing theme tokens (primary, success, destructive, warning).
const TONES: Record<DialogTone, { Icon: typeof Info; bar: string; bubble: string }> = {
     default: { Icon: Info, bar: "bg-primary", bubble: "bg-accent text-primary" },
     success: { Icon: CheckCircle2, bar: "bg-success", bubble: "bg-success/15 text-success" },
     danger: { Icon: XCircle, bar: "bg-destructive", bubble: "bg-destructive/15 text-destructive" },
     warning: { Icon: AlertTriangle, bar: "bg-warning", bubble: "bg-warning/25 text-warning" },
};

/**
 * Shared dialog. With no `tone` it looks like a normal form dialog (a thin primary bar on top).
 * With a `tone` it also shows a big icon, so approve / reject / warning dialogs are obvious at a glance.
 */
export default function Modal({
     title, subtitle, onClose, children, tone,
}: { title: string; subtitle?: string; onClose: () => void; children: ReactNode; tone?: DialogTone }) {
     const [mounted, setMounted] = useState(false);
     const titleId = useId();
     const panel = useRef<HTMLDivElement>(null);
     useEffect(() => setMounted(true), []);

     useEffect(() => {
          const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
          document.addEventListener("keydown", onKey);
          return () => document.removeEventListener("keydown", onKey);
     }, [onClose]);

     // keep the page behind from scrolling while the dialog is open
     useEffect(() => {
          const previous = document.body.style.overflow;
          document.body.style.overflow = "hidden";
          return () => { document.body.style.overflow = previous; };
     }, []);

     useEffect(() => {
          if (mounted) panel.current?.focus();
     }, [mounted]);

     if (!mounted) return null;
     const look = TONES[tone ?? "default"];

     return createPortal(
          <div className="fixed inset-0 z-[100] grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby={titleId}>
               <div className="absolute inset-0 bg-black/65 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
               <div
                    ref={panel}
                    tabIndex={-1}
                    className="pop relative z-10 max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-border bg-card text-card-foreground shadow-2xl outline-none"
               >
                    <div className={`h-1.5 w-full ${look.bar}`} aria-hidden="true" />
                    <div className="space-y-5 p-6 sm:p-7">
                         <div className="flex items-start gap-4">
                              {tone && (
                                   <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${look.bubble}`} aria-hidden="true">
                                        <look.Icon className="h-6 w-6" />
                                   </div>
                              )}
                              <div className="min-w-0 flex-1">
                                   <h3 id={titleId} className="text-xl font-semibold leading-snug">{title}</h3>
                                   {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
                              </div>
                              <button
                                   type="button"
                                   onClick={onClose}
                                   aria-label="Close"
                                   className="-mr-2 -mt-1 rounded-lg p-2 text-muted-foreground transition hover:bg-accent"
                              >
                                   <X className="h-5 w-5" />
                              </button>
                         </div>
                         {children}
                    </div>
               </div>
          </div>,
          document.body
     );
}
