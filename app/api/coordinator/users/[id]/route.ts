// app/api/coordinator/users/[id]/route.ts
// Coordinator tools for one student or teacher: activate, deactivate, reset password.
import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../../../../../lib/prisma";
import { assertObjectId, handle, HttpError, parse, requireCoordinator } from "../../../../../lib/api";

const Body = z.object({ action: z.enum(["activate", "deactivate", "reset-password"]) });

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireCoordinator();
    const { id } = await params;
    assertObjectId(id, "User");
    const { action } = parse(Body, await req.json().catch(() => null));

    const target = await prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true },
    });
    // Coordinators (including yourself) are managed outside the app, never from this screen.
    if (!target || target.role === "coordinator") throw new HttpError(404, "User not found");

    if (action === "reset-password") {
      // 12 random characters, shown once. The user changes it at /account/password.
      const tempPassword = randomBytes(9).toString("base64url");
      await prisma.user.update({
        where: { id },
        data: { password: await bcrypt.hash(tempPassword, 12) },
      });
      return NextResponse.json({ ok: true, tempPassword });
    }

    await prisma.user.update({ where: { id }, data: { isActive: action === "activate" } });
    return NextResponse.json({ ok: true });
  });
}
