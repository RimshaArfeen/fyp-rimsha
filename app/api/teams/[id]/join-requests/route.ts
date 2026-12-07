// app/api/teams/[id]/join-requests/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "../../../../../lib/prisma";
import { assertObjectId, handle, HttpError, parse, requireUser } from "../../../../../lib/api";
import { assertTeamsOpen } from "../../../../../lib/cycle";
import { getMembership } from "../../../../../lib/membership";

type Ctx = { params: Promise<{ id: string }> };
const Body = z.object({ message: z.string().trim().max(500).optional() });

export async function POST(req: Request, { params }: Ctx) {
  return handle(async () => {
    const user = await requireUser("student");
    const { id: teamId } = await params;
    assertObjectId(teamId, "Team");
    const { message } = parse(Body, await req.json().catch(() => ({})));
    const cycle = await assertTeamsOpen();

    const team = await prisma.team.findUnique({
      where: { id: teamId },
      select: { cycleId: true, isOpen: true, isLocked: true, maxSize: true, _count: { select: { members: true } } },
    });
    if (!team || team.cycleId !== cycle.id) throw new HttpError(404, "Team not found");
    if (!team.isOpen || team.isLocked) throw new HttpError(409, "This team is not accepting members");
    if (team._count.members >= team.maxSize) throw new HttpError(409, "Team is full");
    if (await getMembership(user.id)) throw new HttpError(409, "You are already in a team this cycle");

    const pending = await prisma.joinRequest.findFirst({
      where: { requesterId: user.id, status: "pending", team: { cycleId: cycle.id } },
    });
    if (pending) throw new HttpError(409, "You already have a pending join request");

    // upsert: [requesterId, teamId] is unique, so a declined student can ask again
    const jr = await prisma.joinRequest.upsert({
      where: { requesterId_teamId: { requesterId: user.id, teamId } },
      create: { requesterId: user.id, teamId, message },
      update: { status: "pending", message: message ?? null },
    });
    return NextResponse.json({ id: jr.id }, { status: 201 });
  });
}

/** Student cancels their own pending request. */
export async function DELETE(_req: Request, { params }: Ctx) {
  return handle(async () => {
    const user = await requireUser("student");
    const { id: teamId } = await params;
    assertObjectId(teamId, "Team");
    const res = await prisma.joinRequest.deleteMany({
      where: { requesterId: user.id, teamId, status: "pending" },
    });
    if (!res.count) throw new HttpError(404, "Request not found");
    return NextResponse.json({ ok: true });
  });
}
