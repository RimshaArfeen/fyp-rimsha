
// app/api/files/[...key]/route.ts
import { NextResponse } from "next/server";
import { get } from "@vercel/blob";
import { prisma } from "../../../../lib/prisma";
import {
  handle,
  HttpError,
  requireUser,
  requireMilestoneAccess,
} from "../../../../lib/api";

export const runtime = "nodejs";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ key: string[] }> }
) {
  return handle(async () => {
    const { key } = await params;
    const storageKey = key.join("/");

    const submission = await prisma.submission.findFirst({
      where: { storageKey },
      select: { id: true, milestoneId: true, fileName: true },
    });
    if (!submission) throw new HttpError(404, "File not found");

    const user = await requireUser();
    await requireMilestoneAccess(submission.milestoneId, user);

    const blob = await get(storageKey, { access: "private" });
    if (!blob || blob.statusCode !== 200)
      throw new HttpError(404, "File not found in storage");

    return new NextResponse(blob.stream, {
      status: 200,
      headers: {
        "Content-Type": blob.blob.contentType || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${submission.fileName.replace(/"/g, "")}"`,
        "Cache-Control": "private, no-store",
      },
    });
  });
}