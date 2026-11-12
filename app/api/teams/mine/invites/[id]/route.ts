// app/api/teams/mine/invites/[id]/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "../../../../../../lib/prisma";
import { requireUser, handle, HttpError, assertObjectId, parse } from "../../../../../../lib/api";
import { addMember, errorResponse } from "../../../../../../lib/team-service";

type Ctx = { params: Promise<{ id: string }> };

const Body = z.object({ action: z.enum(["accept", "decline"]) });

// Invitee: accept or decline an invite sent to them
export function PATCH(req: Request, { params }: Ctx) {
  return handle(async () => {
    const { id } = await params;
    const user = await requireUser("student");
    assertObjectId(id, "Invite");
    const { action } = parse(Body, await req.json().catch(() => null));

    const inv = await prisma.invite.findUnique({ where: { id } });
    if (!inv || inv.inviteeId !== user.id || inv.status !== "pending")
      throw new HttpError(404, "Invite not found");

    // Declining an expired invite is harmless, but accepting one is not allowed
    const isExpired = !!inv.expiresAt && inv.expiresAt.getTime() < Date.now();
    if (isExpired && action === "accept")
      throw new HttpError(410, "This invitation has expired. Ask the team lead to send a new one.");

    try {
      if (action === "decline") {
        await prisma.invite.update({ where: { id }, data: { status: "declined" } });
      } else {
        await prisma.$transaction(async (tx) => {
          await tx.invite.update({ where: { id }, data: { status: "accepted" } });
          await addMember(tx, inv.teamId, user.id);
        });
      }
      return NextResponse.json({ ok: true });
    } catch (e) {
      return errorResponse(e);
    }
  });
}

// Team lead: cancel (or clear an expired) pending invite their team sent
export function DELETE(_req: Request, { params }: Ctx) {
  return handle(async () => {
    const { id } = await params;
    const user = await requireUser("student");
    assertObjectId(id, "Invite");

    const m = await prisma.teamMember.findUnique({
      where: { userId: user.id },
      include: { team: { select: { leadId: true } } },
    });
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