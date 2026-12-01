// app/api/me/state/route.ts
import { NextResponse } from "next/server";
import { handle, requireUser } from "../../../../lib/api";
import { getMembership } from "../../../../lib/membership";

export const dynamic = "force-dynamic";

export async function GET() {
  return handle(async () => {
    const user = await requireUser();
    const m = await getMembership(user.id);

    return NextResponse.json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      teamId: m?.teamId ?? null,
      projectId: m?.team.project?.id ?? null,
    });
  });
}