// app/account/password/PasswordForm.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { api } from "../../../lib/api-client";

const inputCls =
  "w-full px-4 py-2.5 border border-border rounded-lg bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring";

export default function PasswordForm({ backHref }: { backHref: string }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError("");
    if (next !== again) return setError("The new passwords do not match");
    setBusy(true);
    try {
      await api("/api/me/password", "POST", { currentPassword: current, newPassword: next });
      setDone(true);
      setCurrent("");
      setNext("");
      setAgain("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-background flex items-center justify-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm card-surface p-8 flex flex-col gap-4">
        <h1 className="text-xl font-semibold">Change password</h1>

        {done && (
          <p role="status" className="text-sm text-success">
            Password changed. Use it the next time you sign in.
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <label className="text-sm text-muted-foreground">
          Current password
          <input type="password" required className={`${inputCls} mt-1`} value={current} onChange={(e) => setCurrent(e.target.value)} />
        </label>
        <label className="text-sm text-muted-foreground">
          New password
          <input type="password" required minLength={8} className={`${inputCls} mt-1`} placeholder="8+ characters, a letter and a number" value={next} onChange={(e) => setNext(e.target.value)} />
        </label>
        <label className="text-sm text-muted-foreground">
          Repeat new password
          <input type="password" required className={`${inputCls} mt-1`} value={again} onChange={(e) => setAgain(e.target.value)} />
        </label>

        <button type="submit" disabled={busy} className="px-4 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-60">
          {busy ? "Saving..." : "Save password"}
        </button>
        <Link href={backHref} className="text-center text-sm text-muted-foreground hover:underline">
          Back to dashboard
        </Link>
      </form>
    </main>
  );
}
