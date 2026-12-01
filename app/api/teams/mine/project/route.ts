// app/api/teams/mine/project/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "../../../../../lib/prisma";
import {
  handle,
  HttpError,
  parse,
  requireUser,
  assertObjectId,
} from "../../../../../lib/api";

const Body = z.object({
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().max(2000).default(""),
  supervisorId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
});

export async function POST(req: Request) {
  return handle(async () => {
    const me = await requireUser("student");
    const { title, description, supervisorId } = parse(Body, await req.json());

    const m = await prisma.teamMember.findFirst({
      where: { userId: me.id },
      include: { team: { include: { project: { select: { id: true } } } } },
    });
    if (!m) throw new HttpError(403, "You are not in a team");
    if (m.role !== "LEAD" && m.team.leadId !== me.id)
      throw new HttpError(403, "Only the team lead can create the project");
    if (m.team.project) throw new HttpError(409, "Your team already has a project");

    if (supervisorId) {
      assertObjectId(supervisorId, "Supervisor");
      const sup = await prisma.user.findFirst({
        where: { id: supervisorId, role: "teacher", isActive: true },
        select: { id: true },
      });
      if (!sup) throw new HttpError(400, "Supervisor not found");
    }

    const project = await prisma.$transaction(async (tx) => {
      const created = await tx.project.create({
        data: {
          title,
          description,
          teamId: m.teamId,
          cycleId: m.cycleId, // ⚠️ requires team.cycleId to exist; see note below
          supervisorId: null, // NEVER set until the supervisor accepts
          status: supervisorId ? "PENDING" : "DRAFT",
        },
      });

      // Tasks created before the project existed now belong to it.
      await tx.task.updateMany({
        where: { teamId: m.teamId, projectId: null },
        data: { projectId: created.id },
      });

      if (supervisorId) {
        await tx.supervisorRequest.create({
          data: {
            projectId: created.id,
            supervisorId,
            status: "PENDING",
          },
        });
        await tx.team.update({
          where: { id: m.teamId },
          data: { supervisorStatus: "PENDING" },
        });
      } else {
        await tx.team.update({
          where: { id: m.teamId },
          data: { supervisorStatus: "NONE" },
        });
      }

      return created;
    });

    return NextResponse.json({ id: project.id }, { status: 201 });
  });
}