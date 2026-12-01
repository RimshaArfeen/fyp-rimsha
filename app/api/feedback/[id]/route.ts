// app/api/feedback/[id]/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "../../../../lib/prisma";
import { handle, HttpError, parse, requireUser, requireFeedbackAccess } from "../../../../lib/api";

const PatchBody = z.object({ resolved: z.boolean() });

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await params;
    const { resolved } = parse(PatchBody, await req.json());

    const { feedback, isSupervisor } = await requireFeedbackAccess(id, user);
    // Only the supervisor (or the author) can resolve feedback
    if (!isSupervisor && feedback.authorId !== user.id)
      throw new HttpError(403, "Only the supervisor can resolve feedback");

    const updated = await prisma.feedback.update({
      where: { id: feedback.id },
      data: { resolved },
    });
    return NextResponse.json({ id: updated.id, resolved: updated.resolved });
  });
}