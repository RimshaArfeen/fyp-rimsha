// app/api/me/password/route.ts
// Any signed-in user changes their own password (needed after a coordinator reset).
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../../../../lib/prisma";
import { handle, HttpError, parse, requireUser } from "../../../../lib/api";

const Body = z.object({
  currentPassword: z.string().min(1, "Enter your current password").max(72),
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72)
    .regex(/[A-Za-z]/, "Password must contain a letter")
    .regex(/[0-9]/, "Password must contain a number"),
});

export async function POST(req: Request) {
  return handle(async () => {
    const me = await requireUser(undefined, { allowUnapproved: true });
    const { currentPassword, newPassword } = parse(Body, await req.json().catch(() => null));

    const account = await prisma.user.findUnique({
      where: { id: me.id },
      select: { password: true },
    });
    if (!account || !(await bcrypt.compare(currentPassword, account.password)))
      throw new HttpError(400, "Current password is wrong");
    if (currentPassword === newPassword)
      throw new HttpError(400, "Choose a password different from the current one");

    await prisma.user.update({
      where: { id: me.id },
      data: { password: await bcrypt.hash(newPassword, 12) },
    });
    return NextResponse.json({ ok: true });
  });
}
