// lib/page-auth.ts  (server layouts only)
import { redirect } from "next/navigation";
import { HttpError, requireUser } from "./api";
import { prisma } from "./prisma";
import { homeFor, type Role } from "./roles";

/**
 * Signed-in user with the right role. Checks the database, not only the cookie.
 * Students and teachers must also have an APPROVED application in the active cycle,
 * otherwise they are sent to /pending before any dashboard HTML is rendered.
 * Coordinators never apply, so they skip the application check.
 */
export async function requirePageUser(role: Role) {
  let user;
  try {
    user = await requireUser(undefined, { allowUnapproved: true });
  } catch (e) {
    if (e instanceof HttpError && e.status === 401) redirect("/api/session/clear");
    throw e;
  }
  if (user.role !== role) redirect(homeFor(user.role));

  if (role !== "coordinator") {
    const approved = await prisma.application.findFirst({
      where: { userId: user.id, status: "approved", cycle: { isActive: true } },
      select: { id: true },
    });
    if (!approved) redirect("/pending");
  }
  return user;
}
