// lib/cycle.ts
import { prisma } from "./prisma";
import { HttpError } from "./api";

export type Phase =
  | "APPLICATIONS"
  | "TEAM_FORMATION"
  | "SUPERVISOR_REVIEW"
  | "RUNNING"
  | "CLOSED";

const PHASE_LABEL: Record<Phase, string> = {
  APPLICATIONS: "Applications",
  TEAM_FORMATION: "Team formation",
  SUPERVISOR_REVIEW: "Supervisor review",
  RUNNING: "Projects running",
  CLOSED: "Closed",
};

export async function getActiveCycle() {
  return prisma.cycle.findFirst({ where: { isActive: true }, orderBy: { createdAt: "desc" } });
}

export async function requireActiveCycle() {
  const cycle = await getActiveCycle();
  if (!cycle) throw new HttpError(409, "No active FYP cycle");
  return cycle;
}

/**
 * The one place that decides "is this action allowed in the current phase?".
 * Call it at the top of every route that belongs to a phase.
 */
export async function assertPhase(...allowed: Phase[]) {
  const cycle = await requireActiveCycle();
  if (!allowed.includes(cycle.phase as Phase)) {
    const now = PHASE_LABEL[cycle.phase as Phase] ?? cycle.phase;
    const needed = allowed.map((p) => PHASE_LABEL[p]).join(" or ");
    throw new HttpError(409, `Not available now. The cycle is in "${now}"; this works in: ${needed}.`);
  }
  return cycle;
}

/** Creating teams, joining teams and inviting members: team formation only. */
export const assertTeamsOpen = () => assertPhase("TEAM_FORMATION");
