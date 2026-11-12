// app/api/teams/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "../../../lib/prisma";
import { handle, requireUser, parse, HttpError } from "../../../lib/api";

export function GET(req: Request) {
  return handle(async () => {
    const user = await requireUser("student");

    const sp = new URL(req.url).searchParams;
    const q = sp.get("q")?.trim() ?? "";
    const skill = sp.get("skill") ?? "";
    const openOnly = sp.get("openOnly") === "true";

    const [teams, pending, membership] = await Promise.all([
      prisma.team.findMany({
        where: {
          ...(skill && skill !== "all" ? { skills: { has: skill } } : {}),
          ...(q
            ? {
                OR: [
                  { name: { contains: q, mode: "insensitive" } },
                  { project: { is: { title: { contains: q, mode: "insensitive" } } } },
                  { skills: { has: q } },
                ],
              }
            : {}),
        },
        include: {
          project: { select: { title: true } },
          lead: { select: { name: true } },
          members: { include: { user: { select: { name: true } } } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.joinRequest.findMany({
        where: { requesterId: user.id, status: "pending" },
        select: { teamId: true },
      }),
      prisma.teamMember.findUnique({
        where: { userId: user.id },
        select: { teamId: true, role: true },
      }),
    ]);

    const out = teams
      .filter((t) => !openOnly || t.members.length < t.maxSize)
      .map((t) => ({
        id: t.id,
        name: t.name,
        project: t.project?.title ?? "No project yet",
        description: t.description ?? "",
        lead: t.lead.name,
        members: t.members.map((m) => m.user.name),
        maxMembers: t.maxSize,
        skills: t.skills,
      }));

    return NextResponse.json({
      teams: out,
      requestedTeamIds: pending.map((r) => r.teamId),
      me: {
        teamId: membership?.teamId ?? null,
        role: membership ? (membership.role === "LEAD" ? "lead" : "member") : null,
      },
    });
  });
}

const Create = z.object({
  name: z.string().trim().min(2, "Team name is too short"),
  description: z.string().optional(),
  skills: z.array(z.string()).default([]),
  maxSize: z.number().int().min(4).max(5).default(4),
});

export function POST(req: Request) {
  return handle(async () => {
    const user = await requireUser("student");
    const data = parse(Create, await req.json().catch(() => null));

    if (await prisma.teamMember.findUnique({ where: { userId: user.id } }))
      throw new HttpError(409, "You are already in a team");

    const team = await prisma.team.create({
      data: { ...data, leadId: user.id, members: { create: { userId: user.id, role: "LEAD" } } },
    });
    return NextResponse.json({ id: team.id }, { status: 201 });
  });
}