// app/api/teams/mine/tasks/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "../../../../../lib/prisma";
import { handle, HttpError, parse, requireUser } from "../../../../../lib/api";
import { getMembership } from "../../../../../lib/membership";

const Body = z.object({
  title: z.string().trim().min(2, "Write the task first").max(140),
  assignedToId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  due: z.string().datetime().optional(),
});

export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireUser("student");
    const m = await getMembership(user.id);
    if (!m || m.team.leadId !== user.id) throw new HttpError(403, "Only the team lead can assign tasks");
    const { title, assignedToId, due } = parse(Body, await req.json().catch(() => null));

    if (assignedToId) {
      const member = await prisma.teamMember.findFirst({
        where: { teamId: m.teamId, userId: assignedToId },
      });
      if (!member) throw new HttpError(400, "Assignee is not on your team");
    }

    const task = await prisma.task.create({
      data: {
        title,
        teamId: m.teamId,
        projectId: m.team.project?.id ?? null,
        assignedToId: assignedToId ?? null,
        due: due ? new Date(due) : null,
      },
    });
    return NextResponse.json({ id: task.id }, { status: 201 });
  });
}
