// app/api/coordinator/applications/[id]/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "../../../../../lib/prisma";
import { assertObjectId, handle, HttpError, parse, requireCoordinator } from "../../../../../lib/api";

const Body = z.object({
  decision: z.enum(["approved", "rejected"]),
  reason: z.string().trim().max(500).optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const me = await requireCoordinator();
    const { id } = await params;
    assertObjectId(id, "Application");
    const { decision, reason } = parse(Body, await req.json().catch(() => null));

    const app = await prisma.application.findUnique({ where: { id }, include: { cycle: true } });
    if (!app || !app.cycle.isActive) throw new HttpError(404, "Application not found");
    if (app.status !== "pending") throw new HttpError(409, "This application was already reviewed");

    await prisma.application.update({
      where: { id },
      data: {
        status: decision,
        rejectReason: decision === "rejected" ? reason || null : null,
        reviewedById: me.id,
        reviewedAt: new Date(),
      },
    });
    return NextResponse.json({ ok: true });
  });
}
