// app/api/coordinator/projects/[id]/assign/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "../../../../../../lib/prisma";
import { assertObjectId, handle, HttpError, parse, requireCoordinator } from "../../../../../../lib/api";
import { requireActiveCycle } from "../../../../../../lib/cycle";
import { approveProject } from "../../../../../../lib/supervision";

const Body = z.object({ supervisorId: z.string().regex(/^[a-f\d]{24}$/i, "Choose a supervisor") });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const me = await requireCoordinator();
    const { id } = await params;
    assertObjectId(id, "Project");
    const { supervisorId } = parse(Body, await req.json().catch(() => null));

    const cycle = await requireActiveCycle();
    const project = await prisma.project.findUnique({ where: { id }, select: { cycleId: true } });
    if (!project || project.cycleId !== cycle.id) throw new HttpError(404, "Project not found");

    await approveProject(id, supervisorId, { assignedById: me.id });
    return NextResponse.json({ ok: true });
  });
}
