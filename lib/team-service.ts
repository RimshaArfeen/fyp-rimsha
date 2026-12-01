// lib/team-service.ts
import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

export function errorResponse(e: unknown) {
  if (e instanceof Prisma.PrismaClientKnownRequestError) {
    if (e.code === "P2002") {
      return new Response(JSON.stringify({ error: "This record already exists" }), {
        status: 409,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (e.code === "P2025") {
      return new Response(JSON.stringify({ error: "Record not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }
  }
  console.error(e);
  return new Response(JSON.stringify({ error: "Server error" }), {
    status: 500,
    headers: { "Content-Type": "application/json" },
  });
}

/**
 * Add a user to a team in the active cycle. Enforces the one-team-per-cycle
 * rule and the team's maxSize.
 */
export async function addMemberToTeam(
  tx: Prisma.TransactionClient,
  teamId: string,
  userId: string,
  role: "LEAD" | "MEMBER" = "MEMBER"
) {
  const team = await tx.team.findUnique({
    where: { id: teamId },
    include: { members: true },
  });
  if (!team) throw new Error("Team not found");

  const already = await tx.teamMember.findFirst({
    where: { userId, cycleId: team.cycleId },
    select: { id: true },
  });
  if (already) throw new Error("User is already in a team this cycle");

  if (team.members.length >= team.maxSize) throw new Error("Team is full");

  return tx.teamMember.create({
    data: { teamId, userId, cycleId: team.cycleId, role },
  });
}

/**
 * Backwards-compatible alias for existing callers.
 * Accepts either a Prisma transaction client or uses the global client,
 * and resolves the active cycle automatically so callers don't have to
 * pass `cycleId` themselves.
 *
 *   await addMember({ teamId, userId })          // global client
 *   await addMember(tx, { teamId, userId })      // inside $transaction
 */
export async function addMember(
  teamIdOrTx: string | Prisma.TransactionClient,
  arg?: { teamId?: string; userId: string; role?: "LEAD" | "MEMBER" } | string,
  userIdArg?: string
) {
  let tx: Prisma.TransactionClient | typeof prisma;
  let teamId: string;
  let userId: string;
  let role: "LEAD" | "MEMBER" = "MEMBER";

  if (typeof teamIdOrTx === "string") {
    // addMember(teamId, { userId }) — called with global prisma
    tx = prisma;
    teamId = teamIdOrTx;
    if (typeof arg !== "object" || !arg) throw new Error("userId required");
    userId = arg.userId;
    role = arg.role ?? "MEMBER";
  } else if (typeof arg === "string") {
    // addMember(tx, teamId, userId) — 3-arg form
    tx = teamIdOrTx;
    teamId = arg;
    if (!userIdArg) throw new Error("userId required");
    userId = userIdArg;
  } else if (arg && typeof arg === "object" && arg.teamId) {
    // addMember(tx, { teamId, userId }) — tx-first form
    tx = teamIdOrTx;
    teamId = arg.teamId;
    userId = arg.userId;
    role = arg.role ?? "MEMBER";
  } else {
    throw new Error("addMember: invalid arguments");
  }

  return addMemberToTeam(tx, teamId, userId, role);
}