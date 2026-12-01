
// app/api/apply/status/route.ts
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { handle, requireUser } from "../../../../lib/api";

export async function GET() {
  return handle(async () => {
    const me = await requireUser();
    const app = await prisma.application.findFirst({
      where: { userId: me.id, cycle: { isActive: true } },
      select: { status: true, rejectReason: true },
    });
    return NextResponse.json({
      status: app?.status ?? null,
      rejectReason: app?.rejectReason ?? null,
    });
  });
}