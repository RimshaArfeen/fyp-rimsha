// app/api/teams/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "../../../lib/prisma";
import { handle, HttpError, parse, requireUser } from "../../../lib/api";
import { assertTeamsOpen, requireActiveCycle } from "../../../lib/cycle";
import { getMembership } from "../../../lib/membership";

export const dynamic = "force-dynamic";

const Body = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).optional(),
  projectDomain: z.string().trim().max(80).optional(),
  skills: z.array(z.string().trim().max(50)).max(20).default([]),
  maxSize: z.number().int().min(2).max(10).default(5),
});

/** Teams of the active cycle, for the Find Teams page. */
export async function GET() {
  return handle(async () => {
    const user = await requireUser("student");
    const cycle = await requireActiveCycle();

    const [teams, requests, mine] = await Promise.all([
      prisma.team.findMany({
        where: { cycleId: cycle.id, isOpen: true, isLocked: false },
        orderBy: { createdAt: "desc" },
        include: {
          lead: { select: { name: true } },
          project: { select: { title: true } },
          members: { orderBy: { joinedAt: "asc" }, include: { user: { select: { name: true } } } },
        },
      }),
      prisma.joinRequest.findMany({
        where: { requesterId: user.id, status: "pending", team: { cycleId: cycle.id } },
        select: { teamId: true },
      }),
      getMembership(user.id),
    ]);

    return NextResponse.json({
      teams: teams.map((t) => ({
        id: t.id,
        name: t.name,
        project: t.project?.title ?? "No project yet",
        description: t.description ?? "",
        lead: t.lead.name,
        members: t.members.map((m) => m.user.name),
        maxMembers: t.maxSize,
        skills: t.skills,
      })),
      requestedTeamIds: requests.map((r) => r.teamId),
      me: {
        teamId: mine?.teamId ?? null,
        role: mine ? (mine.role === "LEAD" ? "lead" : "member") : null,
      },
    });
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireUser("student");
    const data = parse(Body, await req.json().catch(() => null));
    const cycle = await assertTeamsOpen();

    if (await getMembership(user.id))
      throw new HttpError(409, "You are already in a team this cycle");

    const team = await prisma.$transaction(async (tx) => {
      const created = await tx.team.create({
        data: {
          name: data.name,
          description: data.description,
          projectDomain: data.projectDomain,
          skills: data.skills,
          maxSize: data.maxSize,
          cycleId: cycle.id,
          leadId: user.id,
          members: { create: { userId: user.id, cycleId: cycle.id, role: "LEAD" } },
        },
      });
      await tx.joinRequest.updateMany({
        where: { requesterId: user.id, status: "pending" },
        data: { status: "declined" },
      });
      return created;
    });

    return NextResponse.json({ id: team.id }, { status: 201 });
  });
}
