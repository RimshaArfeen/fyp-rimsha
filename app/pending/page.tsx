// app/pending/page.tsx
// Where students and teachers wait until the coordinator approves their application.
// Server component: no flash of the dashboard, and no client-side guard.
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, signOut } from "../../lib/auth";
import { HttpError, requireUser } from "../../lib/api";
import { getActiveCycle } from "../../lib/cycle";
import { prisma } from "../../lib/prisma";
import { homeFor } from "../../lib/roles";

export const dynamic = "force-dynamic";

export default async function PendingPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  let user;
  try {
    user = await requireUser(undefined, { allowUnapproved: true });
  } catch (e) {
    if (e instanceof HttpError && e.status === 401) redirect("/api/session/clear");
    throw e;
  }
  if (user.role === "coordinator") redirect("/coordinator");

  const cycle = await getActiveCycle();
  const application = cycle
    ? await prisma.application.findFirst({
        where: { userId: user.id, cycleId: cycle.id },
        select: { status: true, rejectReason: true },
      })
    : null;

  // Approved people never stay here (this also prevents a redirect loop with the layouts).
  if (application?.status === "approved") redirect(homeFor(user.role));

  let title: string;
  let text: string;
  let canApply = false;

  if (!cycle) {
    title = "No FYP cycle is running";
    text = "The coordinator has not started a cycle yet. Please check back later.";
  } else if (!application) {
    title = "You have not applied for this cycle";
    canApply = cycle.phase === "APPLICATIONS";
    text = canApply
      ? "Submit the application form with the same email and password."
      : "Applications for this cycle are closed. Contact the FYP coordinator.";
  } else if (application.status === "rejected") {
    title = "Your application was rejected";
    text = application.rejectReason || "Contact the FYP coordinator for details.";
  } else {
    title = "Waiting for approval";
    text = "The FYP coordinator has not reviewed your application yet.";
  }

  return (
    <main className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="max-w-md w-full card-surface p-8 text-center flex flex-col gap-3">
        <p className="font-medium">{title}</p>
        <p className="text-sm text-muted-foreground">{text}</p>
        <div className="flex justify-center gap-2 flex-wrap pt-2">
          <Link
            href="/pending"
            prefetch={false}
            className="px-4 py-2 rounded-lg border border-border text-sm hover:bg-accent"
          >
            Check again
          </Link>
          {canApply && (
            <Link href="/apply" className="px-4 py-2 rounded-lg bg-secondary text-secondary-foreground text-sm">
              Apply
            </Link>
          )}
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/login" });
            }}
          >
            <button type="submit" className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm">
              Sign out
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
