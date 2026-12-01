// app/api/teams/[id]/join-requests/[joineeId]/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "../../../../../../lib/prisma";
import { handle, HttpError, parse, requireUser } from "../../../../../../lib/api";

const Body = z.object({ decision: z.enum(["accepted", "declined"]) });

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string; joineeId: string }> }
) {
  return handle(async () => {
    const user = await requireUser("student");
    const { id: teamId, joineeId } = await params;
    const { decision } = parse(Body, await req.json());

    const team = await prisma.team.findUnique({
      where: { id: teamId },
      select: { id: true, cycleId: true, leadId: true, maxSize: true, _count: { select: { members: true } } },
    });
    if (!team) throw new HttpError(404, "Team not found");
    if (team.leadId !== user.id) throw new HttpError(403, "Only the lead can decide join requests");

    const jr = await prisma.joinRequest.findFirst({
      where: { requesterId: joineeId, teamId, status: "pending" },
    });
    if (!jr) throw new HttpError(404, "Request not found");

    if (decision === "declined") {
      await prisma.joinRequest.update({ where: { id: jr.id }, data: { status: "declined" } });
      return NextResponse.json({ ok: true });
    }

    if (team._count.members >= team.maxSize) throw new HttpError(409, "Team is full");

    const alreadyInTeam = await prisma.teamMember.findFirst({
      where: { userId: joineeId, cycleId: team.cycleId },
      select: { id: true },
    });
    if (alreadyInTeam) throw new HttpError(409, "This user is already in a team this cycle");

    await prisma.$transaction([
      prisma.teamMember.create({
        data: { userId: joineeId, teamId, cycleId: team.cycleId, role: "MEMBER" },
      }),
      prisma.joinRequest.update({ where: { id: jr.id }, data: { status: "accepted" } }),
      prisma.joinRequest.updateMany({
        where: { requesterId: joineeId, status: "pending", id: { not: jr.id } },
        data: { status: "declined" },
      }),
    ]);

    return NextResponse.json({ ok: true });
  });
}