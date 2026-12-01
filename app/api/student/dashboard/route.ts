// app/api/student/dashboard/route.ts
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { handle, requireUser } from "../../../../lib/api";
import { getMembership } from "../../../../lib/membership";

export const dynamic = "force-dynamic";

export async function GET() {
  return handle(async () => {
    const user = await requireUser("student");
    const student = { id: user.id, name: user.name, email: user.email };

    const membership = await getMembership(user.id);
    if (!membership) {
      return NextResponse.json({
        student,
        team: null,
        project: null,
        milestones: [],
        tasks: [],
      });
    }

    const team = await prisma.team.findUnique({
      where: { id: membership.teamId },
      include: {
        members: {
          orderBy: { joinedAt: "asc" },
          include: {
            user: { select: { id: true, name: true, lastSeenAt: true } },
          },
        },
        project: {
          include: {
            supervisor: { select: { name: true } },
            milestones: {
              orderBy: { deadline: "asc" },
              include: {
                submissions: {
                  orderBy: { createdAt: "desc" },
                  take: 1,
                  include: { submittedBy: { select: { name: true } } },
                },
              },
            },
          },
        },
        tasks: {
          orderBy: { createdAt: "desc" },
          include: { assignedTo: { select: { name: true } } },
        },
      },
    });

    if (!team) {
      return NextResponse.json({ student, team: null, project: null, milestones: [], tasks: [] });
    }

    return NextResponse.json({
      student,
      team: {
        id: team.id,
        name: team.name,
        members: team.members.map((m) => ({
          id: m.user.id,
          name: m.user.name,
          role: m.role,
          lastSeenAt: m.user.lastSeenAt,
        })),
      },
      project: team.project
        ? {
            id: team.project.id,
            title: team.project.title,
            description: team.project.description,
            status: team.project.status,
            supervisor: team.project.supervisor?.name ?? null,
            timelineStart: team.project.timelineStart,
            timelineEnd: team.project.timelineEnd,
          }
        : null,
      milestones:
        team.project?.milestones.map((m) => ({
          id: m.id,
          title: m.title,
          deadline: m.deadline,
          status: m.status,
          latestSubmission: m.submissions[0] ?? null,
        })) ?? [],
      tasks: team.tasks.map((t) => ({
        id: t.id,
        title: t.title,
        status: t.status,
        due: t.due,
        assignedTo: t.assignedTo?.name ?? null,
      })),
    });
  });
}