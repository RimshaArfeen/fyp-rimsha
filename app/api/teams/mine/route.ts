// app/api/teams/mine/route.ts
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { handle, requireUser } from "../../../../lib/api";
import { getMembership } from "../../../../lib/membership";

export const dynamic = "force-dynamic";

export async function GET() {
  return handle(async () => {
    const user = await requireUser("student");
    const m = await getMembership(user.id);
    if (!m) return NextResponse.json({ team: null });

    const team = await prisma.team.findUnique({
      where: { id: m.teamId },
      include: {
        members: {
          orderBy: { joinedAt: "asc" },
          include: { user: { select: { id: true, name: true, email: true, lastSeenAt: true } } },
        },
        project: { include: { supervisor: { select: { name: true } } } },
        joinRequests: {
          where: { status: "pending" },
          include: { requester: { select: { id: true, name: true, email: true } } },
        },
      },
    });

    return NextResponse.json({ team });
  });
}