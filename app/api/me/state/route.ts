import { NextResponse } from "next/server";
import { handle, requireUser } from "../../../../lib/api";
import { deriveStage, getMembership } from "../../../../lib/membership";

export const dynamic = "force-dynamic";

export async function GET() {
  return handle(async () => {
    const user = await requireUser(undefined, { allowUnapproved: true });
    const m = await getMembership(user.id);
    const projectId = m?.team.project?.id ?? null;

    return NextResponse.json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      stage: deriveStage(m),
      teamId: m?.teamId ?? null,
      projectId,
      isTeamLead: m?.role === "LEAD",
    });
  });
}