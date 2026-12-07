// Download a submission. Only the team and its supervisor may read it.
import path from "path";
import { prisma } from "../../../../../lib/prisma";
import { assertObjectId, handle, HttpError, requireMilestoneAccess, requireUser } from "../../../../../lib/api";
import { openFile } from "../../../../../lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const INLINE: Record<string, string> = {
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
};

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const user = await requireUser();
    assertObjectId(id, "File");
    const s = await prisma.submission.findUnique({ where: { id } });
    if (!s) throw new HttpError(404, "File not found");
    await requireMilestoneAccess(s.milestoneId, user);

    const body = await openFile(s.fileUrl);
    if (!body) throw new HttpError(404, "File not found");
    const type = INLINE[path.extname(s.fileName).toLowerCase()];
    return new Response(body, {
      headers: {
        "Content-Type": type ?? "application/octet-stream",
        "Content-Disposition": `${type ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(s.fileName)}`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  });
}
