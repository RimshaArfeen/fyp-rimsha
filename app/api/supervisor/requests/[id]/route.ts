// app/api/supervisor/requests/[id]/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "../../../../../lib/prisma";
import { handle, HttpError, parse, requireUser, assertObjectId } from "../../../../../lib/api";
import { approveProject } from "../../../../../lib/supervision";
import { assertPhase } from "../../../../../lib/cycle";

const bodySchema = z
  .object({
    decision: z.enum(["ACCEPTED", "DECLINED"]),
    reason: z.string().trim().max(500).optional(),
  })
  .refine((d) => d.decision !== "DECLINED" || !!d.reason, {
    message: "A reason is required to decline",
    path: ["reason"],
  });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const me = await requireUser("teacher");
    const { id } = await params;
    assertObjectId(id, "Request");
    const { decision, reason } = parse(bodySchema, await req.json().catch(() => null));

    const request = await prisma.supervisorRequest.findUnique({
      where: { id },
      include: { project: { include: { cycle: { select: { isActive: true } } } } },
    });
    if (!request) throw new HttpError(404, "Request not found");
    if (request.supervisorId !== me.id) throw new HttpError(403, "This request is not addressed to you");
    if (request.status !== "PENDING") throw new HttpError(409, "This request was already answered");
    if (!request.project.cycle.isActive) throw new HttpError(409, "This cycle is closed");
    await assertPhase("SUPERVISOR_REVIEW");

    if (decision === "ACCEPTED") {
      await approveProject(request.projectId, me.id);
    } else {
      await prisma.$transaction([
        prisma.supervisorRequest.update({
          where: { id },
          data: { status: "DECLINED", reason, decidedAt: new Date() },
        }),
        prisma.project.update({
          where: { id: request.projectId },
          data: { status: "DECLINED", declineReason: reason },
        }),
        prisma.team.update({
          where: { id: request.project.teamId },
          data: { supervisorStatus: "DECLINED" },
        }),
      ]);
    }
    return NextResponse.json({ ok: true, status: decision });
  });
}
