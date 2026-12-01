// app/api/supervisor/requests/route.ts
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { handle, requireUser } from "../../../../lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  return handle(async () => {
    const me = await requireUser("teacher");

    const requests = await prisma.supervisorRequest.findMany({
      where: { supervisorId: me.id },
      orderBy: { createdAt: "desc" },
      include: {
        project: {
          include: {
            team: {
              include: {
                lead: { select: { name: true } },
                members: { include: { user: { select: { name: true } } } },
              },
            },
          },
        },
      },
    });

    const data = requests.map((r) => ({
      id: r.id,
      projectId: r.projectId,
      teamName: r.project.team.name,
      projectTitle: r.project.title,
      description: r.project.description,
      domain: r.project.team.projectDomain ?? "Not specified",
      skills: r.project.team.skills,
      lead: r.project.team.lead.name,
      members: r.project.team.members.map((m) => ({
        name: m.user.name,
        role: m.role === "LEAD" ? "Lead" : "Member",
      })),
      message: r.message ?? "",
      date: r.createdAt.toISOString(),
      status: r.status,
      reason: r.reason ?? undefined,
    }));

    return NextResponse.json(data);
  });
}