// components/ApplyGuard.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Loader from "./Loader";

export default function ApplyGuard({
  children,
  role,
  email,
}: {
  children: React.ReactNode;
  role?: string;   // kept for backward compatibility with the layout call sites
  email?: string;
}) {
  const router = useRouter();
  const [state, setState] = useState<"loading" | "ok" | "denied">("loading");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/apply/status", { cache: "no-store" })
      .then(async (r) => {
        if (cancelled) return;
        if (r.status === 401) {
          router.replace("/login?next=/apply");
          return;
        }
        const d = (await r.json()) as { status: string | null; rejectReason?: string | null };
        if (!d.status) {
          router.replace("/apply");
          return;
        }
        if (d.status === "rejected") {
          setState("denied");
          return;
        }
        setState("ok");
      })
      .catch(() => setState("ok"));
    return () => {
      cancelled = true;
    };
  }, [router]);

  if (state === "loading") return <Loader fullScreen message="Checking your application..." />;
  if (state === "denied")
    return (
      <div className="max-w-md mx-auto card-surface p-8 text-center">
        <p className="font-medium mb-2">Your application was rejected</p>
        <p className="text-sm text-muted-foreground">Contact the FYP coordinator for details.</p>
      </div>
    );
  return <>{children}</>;
}