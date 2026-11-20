

// app/api/supervisor/projects/[id]/feedback/route.ts
import { NextResponse } from "next/server";
import { prisma } from "../../../../../../lib/prisma";
import { handle, requireUser, HttpError, assertObjectId } from "../../../../../../lib/api";

type Ctx = { params: Promise<{ id: string }> };

const when = (d: Date) =>
  d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" });

/** All feedback threads (with replies) of a project the caller supervises. */
export function GET(_req: Request, { params }: Ctx) {
  return handle(async () => {
    const { id } = await params;
    const user = await requireUser("teacher");
    assertObjectId(id, "Project");

    const project = await prisma.project.findUnique({
      where: { id },
      select: { supervisorId: true },
    });
    if (!project || project.supervisorId !== user.id) throw new HttpError(404, "Project not found");

    const rows = await prisma.feedback.findMany({
      where: { projectId: id },
      orderBy: { createdAt: "desc" },
      include: {
        author: { select: { id: true, name: true } },
        milestone: { select: { title: true } },
        replies: {
          orderBy: { createdAt: "asc" },
          include: { author: { select: { id: true, name: true } } },
        },
      },
    });

    return NextResponse.json({
      feedback: rows.map((f) => ({
        id: f.id,
        author: f.author.name,
        mine: f.authorId === user.id,
        date: when(f.createdAt),
        body: f.content,
        snippet: f.content.length > 120 ? f.content.slice(0, 117) + "…" : f.content,
        resolved: f.resolved,
        milestone: f.milestone?.title ?? null,
        replies: f.replies.map((r) => ({
          id: r.id,
          author: r.author.name,
          text: r.content,
          date: when(r.createdAt),
          mine: r.authorId === user.id,
        })),
      })),
    });
  });
}