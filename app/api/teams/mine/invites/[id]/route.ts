// app/api/teams/mine/invites/[id]/route.ts
import { NextResponse } from "next/server";
import { prisma } from "../../../../../../lib/prisma";
import { requireUser, handle, HttpError, assertObjectId } from "../../../../../../lib/api";
import { getMembership } from "../../../../../../lib/membership";

type Ctx = { params: Promise<{ id: string }> };

// Team lead: cancel (or clear an expired) pending invite their team sent
export function DELETE(_req: Request, { params }: Ctx) {
  return handle(async () => {
    const { id } = await params;
    const user = await requireUser("student");
    assertObjectId(id, "Invite");

    const m = await getMembership(user.id);
    if (!m) throw new HttpError(403, "You are not in a team");
    if (m.role !== "LEAD" && m.team.leadId !== user.id)
      throw new HttpError(403, "Only the team lead can cancel invites");

    const inv = await prisma.invite.findUnique({ where: { id } });
    if (!inv || inv.teamId !== m.teamId || inv.status !== "pending")
      throw new HttpError(404, "Invite not found");

    // Expired invites are still "pending" in the DB, so the lead can clear them too
    await prisma.invite.update({ where: { id }, data: { status: "cancelled" } });
    return NextResponse.json({ ok: true });
  });
}