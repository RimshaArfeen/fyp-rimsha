// app/api/coordinator/overview/route.ts
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { handle, requireCoordinator } from "../../../../lib/api";
import { getActiveCycle } from "../../../../lib/cycle";

export const dynamic = "force-dynamic";

export async function GET() {
  return handle(async () => {
    await requireCoordinator();
    const cycle = await getActiveCycle();
    if (!cycle)
      return NextResponse.json({ cycle: null, applications: [], teams: [], supervisors: [], templates: [] });

    const [applications, teams, teachers, templates] = await Promise.all([
      prisma.application.findMany({
        where: { cycleId: cycle.id },
        orderBy: { createdAt: "desc" },
        include: {
          user: {
            select: {
              name: true, email: true, role: true, registrationNumber: true,
              employeeId: true, skills: true, supervisionDomains: true,
            },
          },
        },
      }),
      prisma.team.findMany({
        where: { cycleId: cycle.id },
        orderBy: { createdAt: "asc" },
        include: {
          lead: { select: { name: true } },
          _count: { select: { members: true } },
          project: {
            include: {
              supervisor: { select: { name: true } },
              supervisorRequests: {
                orderBy: { createdAt: "desc" },
                take: 1,
                include: { supervisor: { select: { name: true } } },
              },
            },
          },
        },
      }),
      prisma.user.findMany({
        where: {
          role: "teacher",
          isActive: true,
          applications: { some: { cycleId: cycle.id, status: "approved" } },
        },
        orderBy: { name: "asc" },
        select: {
          id: true, name: true, maxProjects: true,
          supervisedProjects: { where: { cycleId: cycle.id, status: "APPROVED" }, select: { id: true } },
        },
      }),
      prisma.milestoneTemplate.findMany({ where: { cycleId: cycle.id }, orderBy: { deadline: "asc" } }),
    ]);

    return NextResponse.json({
      cycle: { name: cycle.name, phase: cycle.phase, deadline: cycle.applicationDeadline },
      applications: applications.map((a) => ({
        id: a.id,
        status: a.status,
        name: a.user.name,
        email: a.user.email,
        role: a.user.role,
        detail: [
          a.user.role === "teacher" ? a.user.employeeId : a.user.registrationNumber,
          (a.user.role === "teacher" ? a.user.supervisionDomains : a.user.skills).slice(0, 3).join(", "),
        ].filter(Boolean).join(" • "),
      })),
      teams: teams.map((t) => ({
        id: t.id,
        name: t.name,
        lead: t.lead.name,
        size: t._count.members,
        projectId: t.project?.id ?? null,
        project: t.project?.title ?? null,
        status: t.supervisorStatus,
        supervisor:
          t.project?.supervisor?.name ?? t.project?.supervisorRequests[0]?.supervisor.name ?? null,
        reason: t.project?.declineReason ?? null,
      })),
      supervisors: teachers.map((s) => ({
        id: s.id,
        name: s.name,
        slots: s.maxProjects,
        left: Math.max(0, s.maxProjects - s.supervisedProjects.length),
      })),
      templates: templates.map((t) => ({ id: t.id, title: t.title, deadline: t.deadline })),
    });
  });
}
