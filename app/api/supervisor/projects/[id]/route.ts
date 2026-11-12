
// app/api/supervisor/projects/[id]/route.ts
import { NextResponse } from "next/server";
import { prisma } from "../../../../../lib/prisma";
import { handle, requireUser, HttpError, assertObjectId } from "../../../../../lib/api";

type Ctx = { params: Promise<{ id: string }> };

const initials = (name: string) =>
  name.split(" ").filter(Boolean).slice(0, 2).map((n) => n[0]).join("").toUpperCase() || "?";

/** Read-only project info for the supervisor who owns the project. */
export function GET(_req: Request, { params }: Ctx) {
  return handle(async () => {
    const { id } = await params;
    const user = await requireUser("teacher");
    assertObjectId(id, "Project");

    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        supervisor: { select: { name: true } },
        team: {
          include: {
            members: {
              include: { user: { select: { id: true, name: true, lastSeenAt: true } } },
              orderBy: { joinedAt: "asc" },
            },
          },
        },
      },
    });

    // 404 (not 403) so supervisors can't probe for other projects' ids
    if (!project || project.supervisorId !== user.id) throw new HttpError(404, "Project not found");

    const [totalTasks, doneTasks] = await Promise.all([
      prisma.task.count({ where: { teamId: project.teamId } }),
      prisma.task.count({ where: { teamId: project.teamId, status: "done" } }),
    ]);

    const now = Date.now();
    return NextResponse.json({
      id: project.id,
      title: project.title,
      description: project.description,
      status: project.status,
      teamName: project.team.name,
      supervisor: project.supervisor?.name ?? null,
      startISO: project.timelineStart ? project.timelineStart.toISOString() : null,
      endISO: project.timelineEnd ? project.timelineEnd.toISOString() : null,
      members: project.team.members.map((m) => ({
        id: m.user.id,
        name: m.user.name,
        initials: initials(m.user.name),
        isLead: m.role === "LEAD" || project.team.leadId === m.user.id,
        online: !!m.user.lastSeenAt && now - m.user.lastSeenAt.getTime() < 2 * 60_000,
      })),
      tasks: { total: totalTasks, done: doneTasks },
    });
  });
}