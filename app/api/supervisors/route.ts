// app/api/supervisors/route.ts
// Approved supervisors of the active cycle, with free slots.
import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { handle, requireUser } from "../../../lib/api";
import { requireActiveCycle } from "../../../lib/cycle";

export const dynamic = "force-dynamic";

export async function GET() {
  return handle(async () => {
    await requireUser("student");
    const cycle = await requireActiveCycle();

    const teachers = await prisma.user.findMany({
      where: {
        role: "teacher",
        isActive: true,
        applications: { some: { cycleId: cycle.id, status: "approved" } },
      },
      select: {
        id: true,
        name: true,
        department: true,
        maxProjects: true,
        supervisedProjects: { where: { cycleId: cycle.id, status: "APPROVED" }, select: { id: true } },
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({
      supervisors: teachers.map((t) => ({
        id: t.id,
        name: t.name,
        department: t.department,
        slotsLeft: Math.max(0, t.maxProjects - t.supervisedProjects.length),
      })),
    });
  });
}
