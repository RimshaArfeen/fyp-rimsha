// Supervisor requests addressed to the signed-in teacher (active cycle).
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { handle, requireUser } from "../../../../lib/api";
import { fmtDate } from "../../../../lib/format";

export const dynamic = "force-dynamic";

export async function GET() {
  return handle(async () => {
    const user = await requireUser("teacher");
    const rows = await prisma.supervisorRequest.findMany({
      where: { supervisorId: user.id, project: { cycle: { isActive: true } } },
      orderBy: { createdAt: "desc" },
      include: {
        project: {
          include: {
            team: {
              include: {
                lead: { select: { name: true } },
                members: { orderBy: { joinedAt: "asc" }, include: { user: { select: { id: true, name: true } } } },
              },
            },
          },
        },
      },
    });

    return NextResponse.json({
      requests: rows.map((r) => {
        const { project } = r;
        const { team } = project;
        return {
          id: r.id,
          teamName: team.name,
          projectTitle: project.title,
          description: project.description || "No description added.",
          domain: team.projectDomain || "Not specified",
          skills: team.skills,
          lead: team.lead.name,
          members: team.members.map((m) => ({
            id: m.user.id,
            name: m.user.name,
            role: m.user.id === team.leadId ? "Lead" : "Member",
          })),
          date: fmtDate(r.createdAt),
          status: r.status,
          reason: r.reason,
        };
      }),
    });
  });
}
