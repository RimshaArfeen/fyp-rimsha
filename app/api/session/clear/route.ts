// Clears a stale cookie (deleted or disabled account). A valid session is left alone.
import { redirect } from "next/navigation";
import { signOut } from "../../../../lib/auth";
import { HttpError, requireUser } from "../../../../lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  let valid = true;
  try {
    await requireUser(undefined, { allowUnapproved: true });
  } catch (e) {
    if (!(e instanceof HttpError && e.status === 401)) throw e;
    valid = false;
  }
  if (!valid) await signOut({ redirectTo: "/login" });
  redirect("/post-login");
}
