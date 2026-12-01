// app/api/teams/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "../../../lib/prisma";
import { handle, HttpError, parse, requireUser } from "../../../lib/api";

const Body = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).optional(),
  projectDomain: z.string().trim().max(80).optional(),
  skills: z.array(z.string().trim().max(50)).max(20).default([]),
  maxSize: z.number().int().min(2).max(10).default(5),
});

export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireUser("student");
    const data = parse(Body, await req.json());

    const cycle = await prisma.cycle.findFirst({ where: { isActive: true } });
    if (!cycle) throw new HttpError(409, "No active FYP cycle");
    if (cycle.phase !== "TEAM_FORMATION" && cycle.phase !== "APPLICATIONS")
      throw new HttpError(409, "Team formation is not open");

    const already = await prisma.teamMember.findFirst({
      where: { userId: user.id, cycleId: cycle.id },
      select: { id: true },
    });
    if (already) throw new HttpError(409, "You are already in a team this cycle");

    const team = await prisma.team.create({
      data: {
        name: data.name,
        description: data.description,
        projectDomain: data.projectDomain,
        skills: data.skills,
        maxSize: data.maxSize,
        cycleId: cycle.id,
        leadId: user.id,
        members: {
          create: {
            userId: user.id,
            cycleId: cycle.id, // ← required now
            role: "LEAD",
          },
        },
      },
    });

    return NextResponse.json({ id: team.id }, { status: 201 });
  });
}