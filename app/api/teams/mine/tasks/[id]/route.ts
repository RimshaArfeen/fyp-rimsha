// app/api/teams/mine/tasks/[id]/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { handle, parse } from "../../../../../../lib/api";
import { setTaskStatus } from "../../../../../../lib/tasks";

const Body = z.object({ status: z.enum(["pending", "done", "revision"]) });

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const { status } = parse(Body, await req.json().catch(() => null));
    const task = await setTaskStatus(id, status);
    return NextResponse.json({ id: task.id, status: task.status });
  });
}
