// app/api/supervisor/requests/[id]/route.ts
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

const bodySchema = z
  .object({
    decision: z.enum(["ACCEPTED", "DECLINED"]),
    reason: z.string().trim().max(500).optional(),
  })
  .refine(
    (d) => d.decision !== "DECLINED" || (d.reason && d.reason.length > 0),
    { message: "A reason is required to decline", path: ["reason"] }
  );

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return handle(async () => {
    const me = await requireUser("teacher");
    const { id } = await params;
    assertObjectId(id, "Request");
    const { decision, reason } = parse(bodySchema, await req.json());

    const request = await prisma.supervisorRequest.findUnique({
      where: { id },
    });
    if (!request) throw new HttpError(404, "Request not found");
    if (request.supervisorId !== me.id)
      throw new HttpError(403, "This request is not addressed to you");
    if (request.status !== "PENDING")
      throw new HttpError(409, "This request was already answered");

    const project = await prisma.project.findUnique({
      where: { id: request.projectId },
      select: { id: true, teamId: true, cycleId: true },
    });
    if (!project) throw new HttpError(404, "Project not found");

    if (decision === "ACCEPTED") {
      const supervisor = await prisma.user.findUnique({
        where: { id: me.id },
        select: { maxProjects: true },
      });
      const alreadyApproved = await prisma.project.count({
        where: {
          supervisorId: me.id,
          status: "APPROVED",
          cycleId: project.cycleId,
        },
      });
      if (alreadyApproved >= (supervisor?.maxProjects ?? 5))
        throw new HttpError(
          409,
          `You have reached your limit of ${supervisor?.maxProjects ?? 5} projects for this cycle`
        );

      const templates = await prisma.milestoneTemplate.findMany({
        where: { cycleId: project.cycleId },
        orderBy: { order: "asc" },
      });

      await prisma.$transaction(async (tx) => {
        await tx.supervisorRequest.update({
          where: { id: request.id },
          data: { status: "ACCEPTED", decidedAt: new Date() },
        });

        await tx.supervisorRequest.updateMany({
          where: {
            projectId: project.id,
            id: { not: request.id },
            status: "PENDING",
          },
          data: {
            status: "DECLINED",
            reason: "Team was assigned to another supervisor",
            decidedAt: new Date(),
          },
        });

        await tx.project.update({
          where: { id: project.id },
          data: {
            supervisorId: me.id,
            status: "APPROVED",
            approvedAt: new Date(),
            declineReason: null,
          },
        });

        await tx.team.update({
          where: { id: project.teamId },
          data: { supervisorStatus: "ACCEPTED" },
        });

        if (templates.length) {
          await tx.milestone.createMany({
            data: templates.map((t) => ({
              title: t.title,
              description: t.description ?? undefined,
              deadline: t.deadline,
              projectId: project.id,
              templateId: t.id,
              assigneeIds: [],
            })),
          });
        }
      });

      return NextResponse.json({ ok: true, status: "ACCEPTED" });
    }

    // DECLINED
    await prisma.$transaction(async (tx) => {
      await tx.supervisorRequest.update({
        where: { id: request.id },
        data: { status: "DECLINED", reason, decidedAt: new Date() },
      });
      await tx.project.update({
        where: { id: project.id },
        data: { status: "DECLINED", declineReason: reason },
      });
      await tx.team.update({
        where: { id: project.teamId },
        data: { supervisorStatus: "DECLINED" },
      });
    });

    return NextResponse.json({ ok: true, status: "DECLINED" });
  });
}