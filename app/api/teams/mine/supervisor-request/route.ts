// app/api/teams/mine/supervisor-request/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { handle, HttpError, parse, requireUser } from "../../../../../lib/api";
import { getMembership } from "../../../../../lib/membership";
import { requestSupervisor } from "../../../../../lib/supervision";

const Body = z.object({ supervisorId: z.string().regex(/^[a-f\d]{24}$/i, "Choose a supervisor") });

export async function POST(req: Request) {
  return handle(async () => {
    const me = await requireUser("student");
    const m = await getMembership(me.id);
    if (!m || m.team.leadId !== me.id) throw new HttpError(403, "Only the team lead can do this");
    const { supervisorId } = parse(Body, await req.json().catch(() => null));
    await requestSupervisor(m.teamId, supervisorId);
    return NextResponse.json({ ok: true }, { status: 201 });
  });
}
