// app/api/invites/[token]/route.ts
import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { prisma } from "../../../../lib/prisma";
import { handle, HttpError, requireUser } from "../../../../lib/api";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  return handle(async () => {
    const me = await requireUser("student");
    const { token } = await params;
    const tokenHash = createHash("sha256").update(token).digest("hex");

    const invite = await prisma.invite.findFirst({
      where: { tokenHash, status: "pending" },
      include: { team: { select: { id: true, cycleId: true, maxSize: true, _count: { select: { members: true } } } } },
    });
    if (!invite) throw new HttpError(404, "Invite not found or already used");
    if (invite.expiresAt && invite.expiresAt < new Date())
      throw new HttpError(410, "Invite has expired");

    // Optional: verify the invited email matches the logged-in user
    if (invite.email && invite.email.toLowerCase() !== me.email.toLowerCase())
      throw new HttpError(403, "This invite was sent to a different email");

    if (invite.team._count.members >= invite.team.maxSize)
      throw new HttpError(409, "Team is full");

    const alreadyInTeam = await prisma.teamMember.findFirst({
      where: { userId: me.id, cycleId: invite.team.cycleId },
      select: { id: true },
    });
    if (alreadyInTeam) throw new HttpError(409, "You are already in a team this cycle");

    await prisma.$transaction([
      prisma.teamMember.create({
        data: {
          userId: me.id,
          teamId: invite.team.id,
          cycleId: invite.team.cycleId, // ← now required
          role: "MEMBER",
        },
      }),
      prisma.invite.update({
        where: { id: invite.id },
        data: { status: "accepted", inviteeId: me.id },
      }),
    ]);

    return NextResponse.json({ ok: true, teamId: invite.team.id });
  });
}