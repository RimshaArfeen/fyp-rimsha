// app/api/teams/mine/invites/route.ts
import { NextResponse } from "next/server";
import { prisma } from "../../../../../lib/prisma";
import { handle, HttpError, parse, requireUser } from "../../../../../lib/api";
import { getMembership } from "../../../../../lib/membership";
import { assertTeamsOpen } from "../../../../../lib/cycle";
import { requestSupervisor } from "../../../../../lib/supervision";
import { INVITE_TTL_MS, inviteSchema, newToken } from "../../../../../lib/invites";
import { sendInviteEmail } from "../../../../../lib/mail";

export const runtime = "nodejs";

export async function POST(req: Request) {
  return handle(async () => {
    const me = await requireUser("student");
    const input = parse(inviteSchema, await req.json().catch(() => null));

    const m = await getMembership(me.id);
    if (!m || m.team.leadId !== me.id) throw new HttpError(403, "Only the lead can invite");

    // A registered supervisor picked from the list gets a normal supervisor request.
    if (input.role === "supervisor" && input.inviteeId) {
      await requestSupervisor(m.teamId, input.inviteeId);
      return NextResponse.json({ ok: true }, { status: 201 });
    }

    const { name, email } = input;
    if (!name || !email) throw new HttpError(400, "Enter a name and email");

    const team = await prisma.team.findUniqueOrThrow({
      where: { id: m.teamId },
      include: { project: true, _count: { select: { members: true } } },
    });
    const existing = await prisma.user.findUnique({ where: { email } });

    if (input.role === "member") {
      await assertTeamsOpen();
      if (team._count.members >= team.maxSize) throw new HttpError(409, "Team is full");
      if (existing && existing.role !== "student") throw new HttpError(400, "That account is not a student");
      if (existing && (await getMembership(existing.id)))
        throw new HttpError(409, "This student is already in a team");
    } else {
      if (!team.project) throw new HttpError(409, "Create the project first");
      if (team.project.status === "APPROVED") throw new HttpError(409, "Your project already has a supervisor");
      if (existing && existing.role !== "teacher") throw new HttpError(400, "That account is not a teacher");
    }

    const role = input.role === "supervisor" ? "SUPERVISOR" : "MEMBER";
    const dup = await prisma.invite.findFirst({
      where: { teamId: team.id, email, role, status: "pending", expiresAt: { gt: new Date() } },
    });
    if (dup) throw new HttpError(409, "You already invited this person");

    const base =
      process.env.APP_URL ?? (process.env.NODE_ENV !== "production" ? new URL(req.url).origin : null);
    if (!base) throw new HttpError(500, "APP_URL is not configured");

    const { token, hash } = newToken();
    const invite = await prisma.invite.create({
      data: {
        who: email,
        name,
        email,
        role,
        teamId: team.id,
        invitedById: me.id,
        inviteeId: existing?.id ?? null,
        tokenHash: hash,
        expiresAt: new Date(Date.now() + INVITE_TTL_MS),
      },
    });

    const link = `${base}/invite/${token}`;
    if (!process.env.SMTP_HOST && process.env.NODE_ENV !== "production") {
      console.log(`[dev] SMTP not configured. Invite link for ${email}: ${link}`);
    } else {
      try {
        await sendInviteEmail({
          to: email,
          name,
          role,
          teamName: team.name,
          projectTitle: team.project?.title ?? null,
          projectDescription: team.project?.description ?? null,
          invitedBy: me.name,
          link,
        });
      } catch (e) {
        console.error("Invite email failed:", e);
        await prisma.invite.update({ where: { id: invite.id }, data: { status: "cancelled" } });
        throw new HttpError(502, "Could not send the email. Check the SMTP settings.");
      }
    }

    return NextResponse.json({ id: invite.id }, { status: 201 });
  });
}
