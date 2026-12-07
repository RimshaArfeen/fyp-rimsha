// app/api/student/dashboard/route.ts
// The response shape must match the types in lib/project-store.tsx.
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { handle, requireUser } from "../../../../lib/api";
import { getMembership } from "../../../../lib/membership";
import { dayKey, fmtDate, initials } from "../../../../lib/format";

export const dynamic = "force-dynamic";

const ONLINE_MS = 2 * 60_000;

export async function GET() {
  return handle(async () => {
    const user = await requireUser("student");
    const student = { id: user.id, name: user.name };
    const nothing = {
      student, isLead: false, team: null, project: null,
      tasks: [], milestones: [], submissions: [], feedback: [],
    };

    const membership = await getMembership(user.id);
    if (!membership) return NextResponse.json(nothing);

    const team = await prisma.team.findUnique({
      where: { id: membership.teamId },
      include: {
        members: {
          orderBy: { joinedAt: "asc" },
          include: { user: { select: { id: true, name: true, lastSeenAt: true } } },
        },
        tasks: {
          orderBy: { createdAt: "desc" },
          include: { assignedTo: { select: { name: true } } },
        },
        project: {
          include: {
            supervisor: { select: { name: true } },
            milestones: {
              orderBy: { deadline: "asc" },
              include: {
                submissions: {
                  orderBy: { createdAt: "desc" },
                  include: { submittedBy: { select: { name: true } } },
                },
              },
            },
            feedback: {
              orderBy: { createdAt: "desc" },
              include: {
                author: { select: { name: true } },
                milestone: { select: { title: true } },
                replies: {
                  orderBy: { createdAt: "asc" },
                  include: { author: { select: { name: true } } },
                },
              },
            },
          },
        },
      },
    });
    if (!team) return NextResponse.json(nothing);

    const now = Date.now();
    const members = team.members.map((m) => {
      const isLead = m.role === "LEAD" || team.leadId === m.user.id;
      return {
        id: m.user.id,
        name: m.user.name,
        initials: initials(m.user.name),
        role: isLead ? "Lead" : "Member",
        isLead,
        online: !!m.user.lastSeenAt && now - m.user.lastSeenAt.getTime() < ONLINE_MS,
      };
    });
    const nameOf = new Map(members.map((m) => [m.id, m.name]));
    const p = team.project;

    return NextResponse.json({
      student,
      isLead: members.some((m) => m.id === user.id && m.isLead),
      team: { id: team.id, name: team.name, members },
      project: p
        ? {
            id: p.id,
            title: p.title,
            description: p.description,
            status: p.status,
            supervisor: p.supervisor?.name ?? "Not assigned",
            startDate: fmtDate(p.timelineStart) || "Not set",
            endDate: fmtDate(p.timelineEnd) || "Not set",
            startISO: dayKey(p.timelineStart),
            endISO: dayKey(p.timelineEnd),
            members,
          }
        : null,
      tasks: team.tasks.map((t) => ({
        id: t.id,
        title: t.title,
        status: t.status,
        due: fmtDate(t.due) || "not set",
        to: t.assignedTo?.name ?? null,
      })),
      milestones: (p?.milestones ?? []).map((m) => ({
        id: m.id,
        title: m.title,
        description: m.description ?? "",
        status: m.status,
        due: fmtDate(m.deadline),
        dueISO: m.deadline.toISOString(),
        dueDay: dayKey(m.deadline),
        assigneeIds: m.assigneeIds,
        assignees: m.assigneeIds.map((id) => nameOf.get(id)).filter(Boolean),
        waiting: m.status === "pending" && m.submissions[0]?.status === "pending",
      })),
      submissions: (p?.milestones ?? [])
        .flatMap((m) => m.submissions.map((s) => ({ s, milestone: m })))
        .sort((a, b) => b.s.createdAt.getTime() - a.s.createdAt.getTime())
        .map(({ s, milestone }) => ({
          id: s.id,
          milestoneId: milestone.id,
          milestone: milestone.title,
          fileName: s.fileName,
          fileUrl: `/api/submissions/${s.id}/file`,
          version: s.version,
          submittedBy: s.submittedBy.name,
          date: fmtDate(s.createdAt),
          status: s.status,
          note: s.notes,
        })),
      feedback: (p?.feedback ?? []).map((f) => ({
        id: f.id,
        author: f.author.name,
        date: fmtDate(f.createdAt),
        body: f.content,
        snippet: f.content.length > 120 ? f.content.slice(0, 117) + "…" : f.content,
        resolved: f.resolved,
        read: f.readByIds.includes(user.id),
        milestoneId: f.milestoneId,
        milestone: f.milestone?.title ?? null,
        replies: f.replies.map((r) => ({
          id: r.id,
          author: r.author.name,
          text: r.content,
          date: fmtDate(r.createdAt),
          mine: r.authorId === user.id,
        })),
      })),
    });
  });
}
