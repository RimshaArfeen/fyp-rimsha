// lib/page-auth.ts  (server layouts only)
import { redirect } from "next/navigation";
import { HttpError, requireUser } from "./api";
import { homeFor, type Role } from "./roles";

/** Signed-in user with the right role. Checks the database, not only the cookie. */
export async function requirePageUser(role: Role) {
  let user;
  try {
    user = await requireUser(undefined, { allowUnapproved: true });
  } catch (e) {
    if (e instanceof HttpError && e.status === 401) redirect("/api/session/clear");
    throw e;
  }
  if (user.role !== role) redirect(homeFor(user.role));
  return user;
}
