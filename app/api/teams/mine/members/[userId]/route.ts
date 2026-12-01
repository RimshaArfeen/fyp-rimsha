// app/api/teams/mine/members/[userId]/route.ts
import { NextResponse } from "next/server";
import { prisma } from "../../../../../../lib/prisma";
import { handle, HttpError, requireUser } from "../../../../../../lib/api";
import { getMembership } from "../../../../../../lib/membership";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  return handle(async () => {
    const me = await requireUser("student");
    const { userId } = await params;

    const m = await getMembership(me.id);
    if (!m) throw new HttpError(403, "You are not in a team");
    if (m.team.leadId !== me.id) throw new HttpError(403, "Only the lead can remove members");
    if (userId === me.id) throw new HttpError(400, "Lead cannot remove themselves");

    const target = await prisma.teamMember.findFirst({
      where: { userId, cycleId: m.cycleId },
      select: { id: true },
    });
    if (!target) throw new HttpError(404, "Member not found in your team");

    await prisma.teamMember.delete({ where: { id: target.id } });
    return NextResponse.json({ ok: true });
  });
}