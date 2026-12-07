// lib/tasks.ts
import { prisma } from "./prisma";
import { assertObjectId, HttpError, requireUser } from "./api";
import { getMembership } from "./membership";

/** The assignee or the team lead may change a task of their own team. */
export async function setTaskStatus(id: string, status: "pending" | "done" | "revision") {
  assertObjectId(id, "Task");
  const user = await requireUser("student");
  const m = await getMembership(user.id);
  if (!m) throw new HttpError(403, "You are not in a team");

  const task = await prisma.task.findFirst({ where: { id, teamId: m.teamId } });
  if (!task) throw new HttpError(404, "Task not found");
  if (m.team.leadId !== user.id && task.assignedToId !== user.id)
    throw new HttpError(403, "You can only update your own tasks");

  return prisma.task.update({ where: { id }, data: { status } });
}
