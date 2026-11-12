

// app/api/feedback/[id]/replies/[replyId]/route.ts
import { NextResponse } from "next/server";
import { prisma } from "../../../../../../lib/prisma";
import { HttpError, handle, requireUser, requireFeedbackAccess, assertObjectId } from "../../../../../../lib/api";

type Ctx = { params: Promise<{ id: string; replyId: string }> };

/** Only the author of a reply can delete it (and only if they still have access to the feedback). */
export function DELETE(_req: Request, { params }: Ctx) {
  return handle(async () => {
    const { id, replyId } = await params;
    const user = await requireUser();
    await requireFeedbackAccess(id, user);
    assertObjectId(replyId, "Reply");

    const reply = await prisma.feedbackReply.findUnique({ where: { id: replyId } });
    // the reply must belong to THIS feedback, otherwise the URL could target another thread
    if (!reply || reply.feedbackId !== id) throw new HttpError(404, "Reply not found");
    if (reply.authorId !== user.id) throw new HttpError(403, "You can only delete your own replies");

    await prisma.feedbackReply.delete({ where: { id: replyId } });
    return NextResponse.json({ ok: true });
  });
}