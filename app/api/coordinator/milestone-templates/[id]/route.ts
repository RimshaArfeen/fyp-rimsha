// app/api/coordinator/milestone-templates/[id]/route.ts
import { NextResponse } from "next/server";
import { prisma } from "../../../../../lib/prisma";
import { assertObjectId, handle, requireCoordinator } from "../../../../../lib/api";

/** Removes the template only. Milestones already copied to projects are kept. */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireCoordinator();
    const { id } = await params;
    assertObjectId(id, "Template");
    await prisma.milestoneTemplate.deleteMany({ where: { id, cycle: { isActive: true } } });
    return NextResponse.json({ ok: true });
  });
}
