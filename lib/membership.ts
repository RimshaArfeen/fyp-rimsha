// lib/membership.ts
import { prisma } from "./prisma";

/**
 * Returns the current user's TeamMember row in the active cycle, or null.
 * Replaces every `findUnique({ where: { userId } })` from the old schema.
 */
export async function getMembership(userId: string) {
  return prisma.teamMember.findFirst({
    where: { userId, cycle: { isActive: true } },
    include: {
      team: {
        include: {
          project: { select: { id: true } },
        },
      },
    },
  });
}

/**
 * Same, but throws if the user isn't in a team in the active cycle.
 * Used by routes that require membership.
 */
export async function requireMembershipOrThrow(userId: string) {
  const m = await getMembership(userId);
  if (!m) {
    const err = new Error("You are not in a team");
    (err as Error & { status?: number }).status = 403;
    throw err;
  }
  return m;
}

/**
 * Numeric stage for the student progress widget (unchanged semantics).
 *   1 = no team
 *   2 = team, no project
 *   3 = team + project
 */
export async function membershipStage(userId: string): Promise<1 | 2 | 3> {
  const m = await getMembership(userId);
  if (!m) return 1;
  return m.team.project ? 3 : 2;
}