// app/api/cycle/route.ts  (public: the Apply page needs it before login)
import { NextResponse } from "next/server";
import { handle } from "../../../lib/api";
import { getActiveCycle } from "../../../lib/cycle";

export const dynamic = "force-dynamic";

export async function GET() {
  return handle(async () => {
    const c = await getActiveCycle();
    return NextResponse.json({
      cycle: c
        ? { name: c.name, phase: c.phase, deadline: c.applicationDeadline.toISOString() }
        : null,
    });
  });
}
