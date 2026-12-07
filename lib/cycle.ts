// lib/cycle.ts
import { prisma } from "./prisma";
import { HttpError } from "./api";

export async function getActiveCycle() {
  return prisma.cycle.findFirst({ where: { isActive: true }, orderBy: { createdAt: "desc" } });
}

export async function requireActiveCycle() {
  const cycle = await getActiveCycle();
  if (!cycle) throw new HttpError(409, "No active FYP cycle");
  return cycle;
}

/** Creating and joining teams is allowed only until team formation ends. */
export async function assertTeamsOpen() {
  const cycle = await requireActiveCycle();
  if (cycle.phase !== "APPLICATIONS" && cycle.phase !== "TEAM_FORMATION")
    throw new HttpError(409, "Team formation is closed");
  return cycle;
}
