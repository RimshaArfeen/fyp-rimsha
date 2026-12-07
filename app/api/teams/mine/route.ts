// app/api/teams/mine/route.ts
// The response shape must match the Data type in app/(student)/my-team/page.tsx.
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { handle, requireUser } from "../../../../lib/api";
import { getMembership } from "../../../../lib/membership";

export const dynamic = "force-dynamic";

export async function GET() {
  return handle(async () => {
    const user = await requireUser("student");
    const empty = {
      team: null, isLead: false, members: [], joinRequests: [], invites: [],
      tasks: [], stats: { joinRequests: 0, invites: 0 }, project: null,
    };
    const m = await getMembership(user.id);
    if (!m) return NextResponse.json(empty);

    const team = await prisma.team.findUnique({
      where: { id: m.teamId },
      include: {
        members: {
          orderBy: { joinedAt: "asc" },
          include: { user: { select: { id: true, name: true, email: true, skills: true } } },
        },
        joinRequests: {
          where: { status: "pending" },
          orderBy: { createdAt: "desc" },
          include: { requester: { select: { id: true, name: true, skills: true } } },
        },
        invites: { where: { status: "pending" }, orderBy: { createdAt: "desc" } },
        tasks: { orderBy: { createdAt: "desc" }, include: { assignedTo: { select: { name: true } } } },
        project: {
          include: {
            supervisor: { select: { name: true } },
            milestones: { select: { status: true } },
            supervisorRequests: {
              orderBy: { createdAt: "desc" },
              take: 1,
              include: { supervisor: { select: { name: true } } },
            },
          },
        },
      },
    });
    if (!team) return NextResponse.json(empty);

    const isLead = m.role === "LEAD" || team.leadId === user.id;
    const now = Date.now();
    const p = team.project;
    const total = p?.milestones.length ?? 0;
    const approved = p?.milestones.filter((x) => x.status === "approved").length ?? 0;

    const joinRequests = isLead
      ? team.joinRequests.map((r) => ({
          id: r.id,
          userId: r.requester.id,
          name: r.requester.name,
          skills: r.requester.skills,
          message: r.message,
        }))
      : [];
    const invites = isLead
      ? team.invites.map((i) => ({
          id: i.id,
          who: i.who,
          expiresAt: i.expiresAt?.toISOString() ?? null,
          expired: !!i.expiresAt && i.expiresAt.getTime() < now,
        }))
      : [];

    return NextResponse.json({
      team: {
        id: team.id,
        name: team.name,
        description: team.description ?? "",
        maxSize: team.maxSize,
        skills: team.skills,
        supervisorStatus: team.supervisorStatus,
      },
      isLead,
      members: team.members.map((x) => ({
        id: x.user.id,
        name: x.user.name,
        email: x.user.email,
        skills: x.user.skills,
        isLead: x.role === "LEAD" || team.leadId === x.user.id,
      })),
      joinRequests,
      invites,
      tasks: team.tasks.map((t) => ({
        id: t.id,
        title: t.title,
        status: t.status,
        assignedToId: t.assignedToId,
        assignedToName: t.assignedTo?.name ?? null,
      })),
      stats: { joinRequests: joinRequests.length, invites: invites.length },
      project: p
        ? {
            id: p.id,
            title: p.title,
            description: p.description,
            status: p.status,
            supervisor: p.supervisor?.name ?? null,
            requestedSupervisor: p.supervisorRequests[0]?.supervisor.name ?? null,
            declineReason: p.declineReason,
            progress: total ? Math.round((approved / total) * 100) : 0,
          }
        : null,
    });
  });
}
