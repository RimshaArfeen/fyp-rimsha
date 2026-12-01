// app/api/teams/[id]/join-requests/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "../../../../../lib/prisma";
import { handle, HttpError, parse, requireUser } from "../../../../../lib/api";

const Body = z.object({
  message: z.string().trim().max(500).optional(),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return handle(async () => {
    const user = await requireUser("student");
    const { id: teamId } = await params;
    const { message } = parse(Body, await req.json().catch(() => ({})));

    const team = await prisma.team.findUnique({
      where: { id: teamId },
      select: { id: true, cycleId: true, isOpen: true, maxSize: true, _count: { select: { members: true } } },
    });
    if (!team) throw new HttpError(404, "Team not found");
    if (!team.isOpen) throw new HttpError(409, "This team is not accepting members");
    if (team._count.members >= team.maxSize) throw new HttpError(409, "Team is full");

    const alreadyInTeam = await prisma.teamMember.findFirst({
      where: { userId: user.id, cycleId: team.cycleId },
      select: { id: true },
    });
    if (alreadyInTeam) throw new HttpError(409, "You are already in a team this cycle");

    const existing = await prisma.joinRequest.findFirst({
      where: { requesterId: user.id, teamId, status: "pending" },
    });
    if (existing) throw new HttpError(409, "You already have a pending request for this team");

    const jr = await prisma.joinRequest.create({
      data: { requesterId: user.id, teamId, message },
    });
    return NextResponse.json({ id: jr.id }, { status: 201 });
  });
}