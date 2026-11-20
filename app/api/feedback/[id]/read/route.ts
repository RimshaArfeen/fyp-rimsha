

// app/api/feedback/[id]/read/route.ts
import { NextResponse } from "next/server";
import { prisma } from "../../../../../lib/prisma";
import { handle, requireUser, requireFeedbackAccess } from "../../../../../lib/api";

export function PATCH(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const user = await requireUser("student");
    const { feedback } = await requireFeedbackAccess(id, user);

    if (!feedback.readByIds.includes(user.id)) {
      await prisma.feedback.update({
        where: { id },
        data: { readByIds: { push: user.id } },
      });
    }
    return NextResponse.json({ ok: true });
  });
}