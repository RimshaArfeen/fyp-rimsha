// app/api/teams/mine/invites/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { randomBytes, createHash } from "crypto";
import { prisma } from "../../../../../lib/prisma";
import { handle, HttpError, parse, requireUser } from "../../../../../lib/api";
import { getMembership } from "../../../../../lib/membership";

const Body = z.object({ email: z.string().email() });

export async function POST(req: Request) {
  return handle(async () => {
    const me = await requireUser("student");
    const { email } = parse(Body, await req.json());

    const m = await getMembership(me.id);
    if (!m) throw new HttpError(403, "You are not in a team");
    if (m.team.leadId !== me.id) throw new HttpError(403, "Only the lead can invite");

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      const already = await prisma.teamMember.findFirst({
        where: { userId: existing.id, cycleId: m.cycleId },
        select: { id: true },
      });
      if (already) throw new HttpError(409, "This user is already in a team this cycle");
    }

    const raw = randomBytes(24).toString("hex");
    const tokenHash = createHash("sha256").update(raw).digest("hex");

    const invite = await prisma.invite.create({
      data: {
        who: email,
        email,
        role: "MEMBER",
        status: "pending",
        teamId: m.teamId,
        invitedById: me.id,
        inviteeId: existing?.id ?? null,
        tokenHash,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    return NextResponse.json({ id: invite.id, token: raw }, { status: 201 });
  });
}