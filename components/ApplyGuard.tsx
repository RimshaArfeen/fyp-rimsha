"use client";

import { useEffect, useState, ReactNode } from "react";
import { useRouter } from "next/navigation";
import { hasAppliedEmail } from "../lib/fyp-cycle";

// Wrap pages with this to lock them until this person has filled the FYP application form.
export default function ApplyGuard({ role, email, children }: { role: "student" | "teacher"; email: string; children: ReactNode }) {
  const router = useRouter();
  const [ok, setOk] = useState(false);

  useEffect(() => {
    if (hasAppliedEmail(email)) setOk(true);
    else router.replace(`/apply?role=${role}`);
  }, [role, email, router]);

  if (!ok) return null;
  return <>{children}</>;
}