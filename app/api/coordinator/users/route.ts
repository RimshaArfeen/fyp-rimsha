// app/api/coordinator/users/route.ts
// Students and teachers (never coordinators), with their application status in the active cycle.
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { handle, requireCoordinator } from "../../../../lib/api";
import { getActiveCycle } from "../../../../lib/cycle";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return handle(async () => {
    await requireCoordinator();
    const params = new URL(req.url).searchParams;
    const role = params.get("role");
    const q = (params.get("q") ?? "").trim().slice(0, 60);

    const users = await prisma.user.findMany({
      where: {
        role: role === "student" || role === "teacher" ? role : { in: ["student", "teacher"] },
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { email: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 200,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        registrationNumber: true,
        employeeId: true,
      },
    });

    const cycle = await getActiveCycle();
    const apps = cycle
      ? await prisma.application.findMany({
          where: { cycleId: cycle.id, userId: { in: users.map((u) => u.id) } },
          select: { id: true, userId: true, status: true },
        })
      : [];
    const appOf = new Map(apps.map((a) => [a.userId, a]));

    return NextResponse.json({
      users: users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        isActive: u.isActive,
        idNumber: u.role === "teacher" ? u.employeeId : u.registrationNumber,
        applicationId: appOf.get(u.id)?.id ?? null,
        applicationStatus: appOf.get(u.id)?.status ?? null,
      })),
    });
  });
}
