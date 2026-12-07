// app/api/invites/[token]/route.ts
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { handle, HttpError, parse, requireUser } from "../../../../lib/api";
import { hashToken, inviteActionSchema } from "../../../../lib/invites";
import { assertPhase, assertTeamsOpen } from "../../../../lib/cycle";
import { approveProject } from "../../../../lib/supervision";

type Ctx = { params: Promise<{ token: string }> };

async function findInvite(token: string) {
  const invite = await prisma.invite.findFirst({
    where: { tokenHash: hashToken(token) },
    include: {
      invitedBy: { select: { name: true } },
      team: { include: { project: true, _count: { select: { members: true } } } },
    },
  });
  if (!invite) throw new HttpError(404, "Invitation not found");
  const expired = !!invite.expiresAt && invite.expiresAt < new Date();
  const state = invite.status === "pending" && expired ? "expired" : invite.status;
  return { invite, state };
}

/** Public: only someone holding the secret link can see this. */
export async function GET(_req: Request, { params }: Ctx) {
  return handle(async () => {
    const { token } = await params;
    const { invite, state } = await findInvite(token);
    const account = invite.email
      ? await prisma.user.findUnique({ where: { email: invite.email }, select: { id: true } })
      : null;
    const p = invite.team.project;
    return NextResponse.json({
      state,
      role: invite.role,
      name: invite.name ?? invite.who,
      email: invite.email ?? "",
      accountExists: !!account,
      invitedBy: invite.invitedBy?.name ?? "Your team lead",
      team: invite.team.name,
      project: p ? { title: p.title, description: p.description } : null,
    });
  });
}

export async function POST(req: Request, { params }: Ctx) {
  return handle(async () => {
    const me = await requireUser();
    const { token } = await params;
    const { action } = parse(inviteActionSchema, await req.json().catch(() => null));
    const { invite, state } = await findInvite(token);

    if (state !== "pending") throw new HttpError(410, `This invitation is ${state}`);
    if (!invite.email || invite.email.toLowerCase() !== me.email.toLowerCase())
      throw new HttpError(403, "This invite was sent to a different email");
    const wanted = invite.role === "SUPERVISOR" ? "teacher" : "student";
    if (me.role !== wanted) throw new HttpError(403, `Log in with a ${wanted} account`);

    if (action === "decline") {
      await prisma.invite.update({ where: { id: invite.id }, data: { status: "declined", inviteeId: me.id } });
      return NextResponse.json({ ok: true });
    }

    if (invite.role === "SUPERVISOR") {
      await assertPhase("SUPERVISOR_REVIEW");
      if (!invite.team.project) throw new HttpError(409, "The team has no project yet");
      await approveProject(invite.team.project.id, me.id);
      await prisma.invite.update({ where: { id: invite.id }, data: { status: "accepted", inviteeId: me.id } });
    } else {
      const cycle = await assertTeamsOpen();
      if (invite.team.cycleId !== cycle.id) throw new HttpError(409, "This invitation is from an old cycle");
      await prisma.$transaction(async (tx) => {
        const count = await tx.teamMember.count({ where: { teamId: invite.teamId } });
        if (count >= invite.team.maxSize) throw new HttpError(409, "Team is full");
        const taken = await tx.teamMember.findFirst({ where: { userId: me.id, cycleId: cycle.id } });
        if (taken) throw new HttpError(409, "You are already in a team this cycle");
        await tx.teamMember.create({
          data: { userId: me.id, teamId: invite.teamId, cycleId: cycle.id, role: "MEMBER" },
        });
        await tx.invite.update({ where: { id: invite.id }, data: { status: "accepted", inviteeId: me.id } });
        await tx.joinRequest.updateMany({
          where: { requesterId: me.id, status: "pending" },
          data: { status: "declined" },
        });
      });
    }
    return NextResponse.json({ ok: true, teamId: invite.teamId });
  });
}
