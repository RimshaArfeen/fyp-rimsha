// lib/team-auth.ts
import { NextResponse } from "next/server";
import { requireUser } from "./api";
import { getMembership } from "./membership";

/**
 * Ensures the user is a student who is in a team in the active cycle.
 * Returns { user, membership, teamId } on success, or { error: Response }.
 */
export async function requireMember() {
  const user = await requireUser("student");
  const membership = await getMembership(user.id);
  if (!membership) {
    return {
      error: NextResponse.json({ error: "You are not in a team" }, { status: 403 }),
    };
  }
  return { user, membership, teamId: membership.teamId , role: membership.role,};
}

/**
 * Ensures the user is the lead of their team in the active cycle.
 * Returns { user, membership, teamId } on success, or { error: Response }.
 */
export async function requireLead() {
  const user = await requireUser("student");
  const membership = await getMembership(user.id);
  if (!membership) {
    return {
      error: NextResponse.json({ error: "You are not in a team" }, { status: 403 }),
    };
  }
  const isLead =
    membership.role === "LEAD" || membership.team.leadId === user.id;
  if (!isLead) {
    return {
      error: NextResponse.json(
        { error: "Only the team lead can do this" },
        { status: 403 }
      ),
    };
  }
  return { user, membership, teamId: membership.teamId };
}