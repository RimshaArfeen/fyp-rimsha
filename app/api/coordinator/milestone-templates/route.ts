// app/api/coordinator/milestone-templates/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "../../../../lib/prisma";
import { handle, HttpError, parse, requireCoordinator } from "../../../../lib/api";
import { requireActiveCycle } from "../../../../lib/cycle";
import { toDay } from "../../../../lib/format";

const Body = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(120),
  deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a deadline"),
});

export async function POST(req: Request) {
  return handle(async () => {
    await requireCoordinator();
    const { title, deadline } = parse(Body, await req.json().catch(() => null));
    const cycle = await requireActiveCycle();

    const templates = await prisma.milestoneTemplate.findMany({ where: { cycleId: cycle.id } });
    if (templates.some((t) => t.title.toLowerCase() === title.toLowerCase()))
      throw new HttpError(409, "A template with this title already exists");

    await prisma.$transaction(async (tx) => {
      const t = await tx.milestoneTemplate.create({
        data: { title, deadline: toDay(deadline), order: templates.length, cycleId: cycle.id },
      });
      // projects that were approved earlier get it too
      const projects = await tx.project.findMany({
        where: { cycleId: cycle.id, status: "APPROVED" },
        select: { id: true },
      });
      if (projects.length) {
        await tx.milestone.createMany({
          data: projects.map((p) => ({
            title, deadline: t.deadline, projectId: p.id, templateId: t.id, assigneeIds: [],
          })),
        });
      }
    });
    return NextResponse.json({ ok: true }, { status: 201 });
  });
}
