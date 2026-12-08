"use client";

import { useState, type ReactNode } from "react";
import Modal, { type DialogTone } from "../project-dashboard/ui/Modal";

// Warning uses the dark ink color because white on the gold is hard to read.
const CONFIRM_BUTTON: Record<DialogTone, string> = {
     default: "bg-primary text-primary-foreground hover:bg-primary-hover",
     success: "bg-success text-success-foreground hover:opacity-90",
     danger: "bg-destructive text-destructive-foreground hover:opacity-90",
     warning: "bg-warning text-[#1e2d2a] hover:opacity-90",
};

type ReasonField = {
     label: string;
     placeholder?: string;
     required?: boolean;
     maxLength?: number;
};

/**
 * "Are you sure?" dialog for approve / reject / delete style actions.
 * - tone: success (green), danger (red), warning (gold) or default (primary)
 * - reason: shows a text box; with `required` the dialog will not confirm until it is filled
 * - onConfirm gets the reason text. The dialog closes when onConfirm finishes.
 *   If onConfirm throws, the message is shown inside the dialog and it stays open.
 */
export default function ConfirmDialog({
     tone = "default", title, subtitle, children, confirmLabel, cancelLabel = "Cancel", reason, onConfirm, onClose,
}: {
     tone?: DialogTone;
     title: string;
     subtitle?: string;
     children?: ReactNode;
     confirmLabel: string;
     cancelLabel?: string;
     reason?: ReasonField;
     onConfirm: (reason: string) => void | Promise<void>;
     onClose: () => void;
}) {
     const [text, setText] = useState("");
     const [error, setError] = useState("");
     const [working, setWorking] = useState(false);

     const submit = async () => {
          if (working) return;
          const value = text.trim();
          if (reason?.required && !value) return setError("Please write a short reason first.");
          setWorking(true);
          setError("");
          try {
               await onConfirm(value);
               onClose();
          } catch (e) {
               setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
               setWorking(false);
          }
     };

     return (
          <Modal title={title} subtitle={subtitle} tone={tone} onClose={working ? () => { } : onClose}>
               {children && <div className="text-sm leading-relaxed text-muted-foreground">{children}</div>}

               {reason && (
                    <label className="block text-sm font-medium">
                         {reason.label}
                         <textarea
                              autoFocus
                              rows={3}
                              maxLength={reason.maxLength ?? 500}
                              placeholder={reason.placeholder}
                              value={text}
                              onChange={(e) => { setText(e.target.value); setError(""); }}
                              className="mt-2 w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-ring"
                         />
                    </label>
               )}

               {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}

               <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-end">
                    <button
                         type="button"
                         onClick={onClose}
                         disabled={working}
                         className="rounded-lg border border-border px-5 py-2.5 text-sm font-medium transition hover:bg-accent disabled:opacity-50"
                    >
                         {cancelLabel}
                    </button>
                    <button
                         type="button"
                         onClick={submit}
                         disabled={working}
                         className={`min-w-36 rounded-lg px-5 py-2.5 text-sm font-semibold transition disabled:opacity-60 ${CONFIRM_BUTTON[tone]}`}
                    >
                         {working ? "Please wait..." : confirmLabel}
                    </button>
               </div>
          </Modal>
     );
}
