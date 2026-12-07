// app/api/coordinator/cycle/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "../../../../lib/prisma";
import { handle, HttpError, parse, requireCoordinator } from "../../../../lib/api";
import { getActiveCycle, requireActiveCycle } from "../../../../lib/cycle";
import { toDay } from "../../../../lib/format";

const Create = z.object({
  name: z.string().trim().min(3, "Give the cycle a name").max(60),
  deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick an application deadline"),
});
const Update = z.object({ action: z.enum(["advance", "end"]) });
const ORDER = ["APPLICATIONS", "TEAM_FORMATION", "SUPERVISOR_REVIEW", "RUNNING"] as const;

export async function POST(req: Request) {
  return handle(async () => {
    const me = await requireCoordinator();
    const { name, deadline } = parse(Create, await req.json().catch(() => null));
    if (await getActiveCycle()) throw new HttpError(409, "End the current cycle first");

    await prisma.cycle.create({
      data: { name, applicationDeadline: toDay(deadline), createdById: me.id },
    });
    return NextResponse.json({ ok: true }, { status: 201 });
  });
}

export async function PATCH(req: Request) {
  return handle(async () => {
    await requireCoordinator();
    const { action } = parse(Update, await req.json().catch(() => null));
    const cycle = await requireActiveCycle();

    if (action === "end") {
      await prisma.cycle.update({
        where: { id: cycle.id },
        data: { isActive: false, phase: "CLOSED", closedAt: new Date() },
      });
      return NextResponse.json({ ok: true });
    }

    const next = ORDER[ORDER.indexOf(cycle.phase as (typeof ORDER)[number]) + 1];
    if (!next) throw new HttpError(409, "The cycle is already in its last phase");
    await prisma.$transaction([
      prisma.cycle.update({ where: { id: cycle.id }, data: { phase: next } }),
      // team formation just ended: lock the teams
      ...(cycle.phase === "TEAM_FORMATION"
        ? [prisma.team.updateMany({ where: { cycleId: cycle.id }, data: { isLocked: true } })]
        : []),
    ]);
    return NextResponse.json({ ok: true });
  });
}
