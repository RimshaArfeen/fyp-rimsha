
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import Loader from "./Loader";

type State = "loading" | "approved" | "pending" | "rejected" | "none" | "error";

export default function ApplyGuard({
  children,
}: {
  children: React.ReactNode;
  role?: string; // kept for the existing layout call sites
  email?: string;
}) {
  const [state, setState] = useState<State>("loading");
  const [reason, setReason] = useState("");

  const check = useCallback(async () => {
    try {
      const res = await fetch("/api/apply/status", { cache: "no-store" });
      // Stale session (for example after re-seeding): clear the cookie, otherwise
      // middleware sends /login back to the dashboard and it loops forever.
      if (res.status === 401) return void signOut({ callbackUrl: "/login" });
      if (!res.ok) return setState("error");
      const d = (await res.json()) as { status: State | null; rejectReason: string | null };
      setReason(d.rejectReason ?? "");
      setState(d.status ?? "none");
    } catch {
      setState("error"); // never unlock the dashboard on a failed check
    }
  }, []);

  useEffect(() => {
    check();
  }, [check]);

  if (state === "approved") return <>{children}</>;
  if (state === "loading") return <Loader fullScreen message="Checking your application..." />;

  const copy = {
    pending: ["Waiting for approval", "The FYP coordinator has not reviewed your application yet."],
    rejected: ["Your application was rejected", reason || "Contact the FYP coordinator for details."],
    none: ["No application for this cycle", "Sign out, then apply with the same email and password."],
    error: ["Could not check your application", "Please try again."],
  }[state];

  return (
    <div className="max-w-md mx-auto card-surface p-8 text-center flex flex-col gap-3">
      <p className="font-medium">{copy[0]}</p>
      <p className="text-sm text-muted-foreground">{copy[1]}</p>
      <div className="flex justify-center gap-2">
        <button onClick={check} className="px-4 py-2 rounded-lg border border-border text-sm">Check again</button>
        <button onClick={() => signOut({ callbackUrl: "/login" })} className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm">Sign out</button>
        {state === "none" && <Link href="/apply" className="px-4 py-2 rounded-lg bg-secondary text-secondary-foreground text-sm">Apply</Link>}
      </div>
    </div>
  );
}