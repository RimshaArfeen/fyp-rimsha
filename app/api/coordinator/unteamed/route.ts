// app/api/coordinator/unteamed/route.ts
// Approved students who are in no team yet, and the teams that still have free seats.
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { handle, requireCoordinator } from "../../../../lib/api";
import { getActiveCycle } from "../../../../lib/cycle";

export const dynamic = "force-dynamic";

export async function GET() {
  return handle(async () => {
    await requireCoordinator();
    const cycle = await getActiveCycle();
    if (!cycle) return NextResponse.json({ students: [], teams: [] });

    const [students, teams] = await Promise.all([
      prisma.user.findMany({
        where: {
          role: "student",
          isActive: true,
          applications: { some: { cycleId: cycle.id, status: "approved" } },
          teamMemberships: { none: { cycleId: cycle.id } },
        },
        orderBy: { name: "asc" },
        select: { id: true, name: true, email: true, registrationNumber: true, skills: true },
      }),
      prisma.team.findMany({
        where: { cycleId: cycle.id },
        orderBy: { name: "asc" },
        select: { id: true, name: true, maxSize: true, _count: { select: { members: true } } },
      }),
    ]);

    return NextResponse.json({
      students: students.map((s) => ({
        id: s.id,
        name: s.name,
        email: s.email,
        registrationNumber: s.registrationNumber,
        skills: s.skills,
      })),
      teams: teams.map((t) => ({
        id: t.id,
        name: t.name,
        seats: Math.max(0, t.maxSize - t._count.members),
      })),
    });
  });
}
