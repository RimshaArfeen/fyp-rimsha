// lib/supervision.ts
// One place for every rule about who supervises which project.
import { prisma } from "./prisma";
import { HttpError } from "./api";
import { assertPhase } from "./cycle";

/** The teacher must be active, approved for the cycle and below capacity. */
export async function assertSupervisorAvailable(supervisorId: string, cycleId: string) {
  const teacher = await prisma.user.findFirst({
    where: {
      id: supervisorId,
      role: "teacher",
      isActive: true,
      applications: { some: { cycleId, status: "approved" } },
    },
    select: { id: true, name: true, maxProjects: true },
  });
  if (!teacher) throw new HttpError(400, "Supervisor not found");
  const used = await prisma.project.count({
    where: { supervisorId, cycleId, status: "APPROVED" },
  });
  if (used >= teacher.maxProjects)
    throw new HttpError(409, `${teacher.name} has no free supervision slot`);
  return teacher;
}

/** Team lead asks a supervisor. The project must not already be approved. */
export async function requestSupervisor(teamId: string, supervisorId: string) {
  await assertPhase("TEAM_FORMATION", "SUPERVISOR_REVIEW");
  const project = await prisma.project.findUnique({ where: { teamId } });
  if (!project) throw new HttpError(409, "Create the project first");
  if (project.status === "APPROVED")
    throw new HttpError(409, "Your project already has a supervisor");

  await assertSupervisorAvailable(supervisorId, project.cycleId);

  const pending = await prisma.supervisorRequest.findFirst({
    where: { projectId: project.id, status: "PENDING" },
  });
  if (pending) throw new HttpError(409, "A supervisor request is already waiting for an answer");

  await prisma.$transaction([
    prisma.supervisorRequest.create({ data: { projectId: project.id, supervisorId } }),
    prisma.project.update({
      where: { id: project.id },
      data: { status: "PENDING", declineReason: null },
    }),
    prisma.team.update({ where: { id: teamId }, data: { supervisorStatus: "PENDING" } }),
  ]);
}

/**
 * Attach a supervisor to a project (accept request, email invite, or coordinator assignment),
 * close other pending requests and copy any missing milestone templates.
 */
export async function approveProject(
  projectId: string,
  supervisorId: string,
  opts: { assignedById?: string } = {}
) {
  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project) throw new HttpError(404, "Project not found");
  if (project.status === "APPROVED") {
    if (project.supervisorId === supervisorId) return;
    if (!opts.assignedById) throw new HttpError(409, "This project already has a supervisor");
  }
  await assertSupervisorAvailable(supervisorId, project.cycleId);

  await prisma.$transaction(async (tx) => {
    const now = new Date();
    const accepted = await tx.supervisorRequest.updateMany({
      where: { projectId, supervisorId, status: "PENDING" },
      data: { status: "ACCEPTED", decidedAt: now },
    });
    if (accepted.count === 0) {
      // keep a history row for coordinator assignments and email invites
      await tx.supervisorRequest.create({
        data: { projectId, supervisorId, status: "ACCEPTED", decidedAt: now },
      });
    }
    await tx.supervisorRequest.updateMany({
      where: { projectId, status: "PENDING" },
      data: { status: "DECLINED", reason: "Team was assigned to another supervisor", decidedAt: now },
    });
    await tx.project.update({
      where: { id: projectId },
      data: {
        supervisorId,
        status: "APPROVED",
        approvedAt: now,
        declineReason: null,
        assignedById: opts.assignedById ?? null,
      },
    });
    await tx.team.update({ where: { id: project.teamId }, data: { supervisorStatus: "ACCEPTED" } });

    const templates = await tx.milestoneTemplate.findMany({
      where: { cycleId: project.cycleId },
      orderBy: { order: "asc" },
    });
    const existing = await tx.milestone.findMany({
      where: { projectId },
      select: { templateId: true },
    });
    const have = new Set(existing.map((m) => m.templateId));
    const missing = templates.filter((t) => !have.has(t.id));
    if (missing.length) {
      await tx.milestone.createMany({
        data: missing.map((t) => ({
          title: t.title,
          description: t.description,
          deadline: t.deadline,
          projectId,
          templateId: t.id,
          assigneeIds: [],
        })),
      });
    }
  });
}
