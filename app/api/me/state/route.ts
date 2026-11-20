// app/api/me/state/route.ts
import { NextResponse } from "next/server";
import { getMembership, deriveStage } from "../../../../lib/membership";
import { handle, requireUser } from "../../../../lib/api";

export function GET() {
  return handle(async () => {
    const user = await requireUser("student");
    const m = await getMembership(user.id);
    return NextResponse.json({
      stage: deriveStage(m),
      teamId: m?.teamId ?? null,
      projectId: m?.team.project?.id ?? null,
      isTeamLead: m?.role === "LEAD",
    });
  });
}