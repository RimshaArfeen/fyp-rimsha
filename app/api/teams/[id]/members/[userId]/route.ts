// app/api/teams/[id]/members/[userId]/route.ts
import { NextResponse } from "next/server";
import { prisma } from "../../../../../../lib/prisma";
import { handle, HttpError, requireUser } from "../../../../../../lib/api";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string; userId: string }> }
) {
  return handle(async () => {
    const me = await requireUser("student");
    const { id: teamId, userId } = await params;

    const team = await prisma.team.findUnique({
      where: { id: teamId },
      select: { id: true, cycleId: true, leadId: true },
    });
    if (!team) throw new HttpError(404, "Team not found");
    if (team.leadId !== me.id) throw new HttpError(403, "Only the lead can remove members");
    if (userId === me.id) throw new HttpError(400, "Lead cannot remove themselves");

    const target = await prisma.teamMember.findFirst({
      where: { userId, cycleId: team.cycleId },
      select: { id: true },
    });
    if (!target) throw new HttpError(404, "Member not found in this team");

    await prisma.teamMember.delete({ where: { id: target.id } });
    return NextResponse.json({ ok: true });
  });
}