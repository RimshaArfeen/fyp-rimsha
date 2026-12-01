// app/api/teams/mine/invites/[id]/route.ts
import { NextResponse } from "next/server";
import { prisma } from "../../../../../../lib/prisma";
import { handle, HttpError, requireUser } from "../../../../../../lib/api";
import { getMembership } from "../../../../../../lib/membership";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return handle(async () => {
    const me = await requireUser("student");
    const { id } = await params;

    const m = await getMembership(me.id);
    if (!m) throw new HttpError(403, "You are not in a team");
    if (m.team.leadId !== me.id) throw new HttpError(403, "Only the lead can cancel invites");

    const inv = await prisma.invite.findUnique({ where: { id } });
    if (!inv || inv.teamId !== m.teamId) throw new HttpError(404, "Invite not found");

    await prisma.invite.update({ where: { id }, data: { status: "cancelled" } });
    return NextResponse.json({ ok: true });
  });
}