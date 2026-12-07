// app/api/teams/mine/requests/[id]/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "../../../../../../lib/prisma";
import { assertObjectId, handle, HttpError, parse, requireUser } from "../../../../../../lib/api";
import { getMembership } from "../../../../../../lib/membership";
import { assertTeamsOpen } from "../../../../../../lib/cycle";

const Body = z.object({ action: z.enum(["accept", "decline"]) });

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    assertObjectId(id, "Request");
    const user = await requireUser("student");
    const m = await getMembership(user.id);
    if (!m || m.team.leadId !== user.id) throw new HttpError(403, "Only the team lead can do this");
    const { action } = parse(Body, await req.json().catch(() => null));

    const jr = await prisma.joinRequest.findUnique({ where: { id } });
    if (!jr || jr.teamId !== m.teamId || jr.status !== "pending")
      throw new HttpError(404, "Request not found");

    if (action === "decline") {
      await prisma.joinRequest.update({ where: { id }, data: { status: "declined" } });
      return NextResponse.json({ ok: true });
    }

    await assertTeamsOpen();
    await prisma.$transaction(async (tx) => {
      const team = await tx.team.findUniqueOrThrow({
        where: { id: m.teamId },
        include: { _count: { select: { members: true } } },
      });
      if (team._count.members >= team.maxSize) throw new HttpError(409, "Team is full");
      const taken = await tx.teamMember.findFirst({
        where: { userId: jr.requesterId, cycleId: team.cycleId },
      });
      if (taken) throw new HttpError(409, "This student is already in a team");

      await tx.teamMember.create({
        data: { userId: jr.requesterId, teamId: team.id, cycleId: team.cycleId, role: "MEMBER" },
      });
      await tx.joinRequest.update({ where: { id }, data: { status: "accepted" } });
      await tx.joinRequest.updateMany({
        where: { requesterId: jr.requesterId, status: "pending" },
        data: { status: "declined" },
      });
    });
    return NextResponse.json({ ok: true });
  });
}
