// app/api/coordinator/teams/[id]/members/route.ts
// Coordinator puts a student who has no team into a team (works in any phase of the active cycle).
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "../../../../../../lib/prisma";
import { assertObjectId, handle, HttpError, parse, requireCoordinator } from "../../../../../../lib/api";
import { requireActiveCycle } from "../../../../../../lib/cycle";

const Body = z.object({ userId: z.string().regex(/^[a-f\d]{24}$/i, "Choose a student") });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireCoordinator();
    const { id } = await params;
    assertObjectId(id, "Team");
    const { userId } = parse(Body, await req.json().catch(() => null));
    const cycle = await requireActiveCycle();

    const team = await prisma.team.findUnique({
      where: { id },
      select: { id: true, cycleId: true, maxSize: true },
    });
    if (!team || team.cycleId !== cycle.id) throw new HttpError(404, "Team not found");

    const student = await prisma.user.findFirst({
      where: {
        id: userId,
        role: "student",
        isActive: true,
        applications: { some: { cycleId: cycle.id, status: "approved" } },
      },
      select: { id: true },
    });
    if (!student) throw new HttpError(400, "Student not found or not approved");

    await prisma.$transaction(async (tx) => {
      const count = await tx.teamMember.count({ where: { teamId: team.id } });
      if (count >= team.maxSize) throw new HttpError(409, "This team is full");
      const taken = await tx.teamMember.findFirst({ where: { userId, cycleId: cycle.id } });
      if (taken) throw new HttpError(409, "This student is already in a team");

      await tx.teamMember.create({
        data: { userId, teamId: team.id, cycleId: cycle.id, role: "MEMBER" },
      });
      await tx.joinRequest.updateMany({
        where: { requesterId: userId, status: "pending" },
        data: { status: "declined" },
      });
    });
    return NextResponse.json({ ok: true }, { status: 201 });
  });
}
