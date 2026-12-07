// app/api/apply/route.ts
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../../../lib/prisma";
import { handle, parse, HttpError } from "../../../lib/api";
import { requireActiveCycle } from "../../../lib/cycle";

const text = (max: number) => z.string().trim().max(max).optional();
const list = z.array(z.string().trim().max(50)).max(30).default([]);

const bodySchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72)
    .regex(/[A-Za-z]/, "Password must contain a letter")
    .regex(/[0-9]/, "Password must contain a number"),
  role: z.enum(["student", "teacher"]),
  contact: text(20),
  // student
  registrationNumber: text(30),
  program: text(80),
  semester: z.number().int().min(1).max(12).optional(),
  cgpa: z.number().min(0).max(4).optional(),
  skills: list,
  interestAreas: list,
  // teacher
  employeeId: text(30),
  department: text(80),
  designation: text(80),
  researchAreas: list,
  supervisionDomains: list,
  maxProjects: z.number().int().min(1).max(20).optional(),
  // free-form answers (idea, notes ...)
  details: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(req: Request) {
  return handle(async () => {
    const data = parse(bodySchema, await req.json().catch(() => null));
    const cycle = await requireActiveCycle();
    const closesAt = new Date(cycle.applicationDeadline);
    closesAt.setUTCHours(18, 59, 59, 999); // 23:59 Pakistan time on the deadline day
    if (cycle.phase !== "APPLICATIONS" || Date.now() > closesAt.getTime())
      throw new HttpError(409, "Applications are closed");

    const { password, details, role, email, ...profile } = data;
    const answers = JSON.parse(JSON.stringify({ ...profile, role, extra: details ?? {} }));

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      // returning user applying to a new cycle: must prove they own the account
      const ok = existing.role === role && (await bcrypt.compare(password, existing.password));
      if (!ok || existing.isActive === false)
        throw new HttpError(409, "An account with this email already exists");
      const prior = await prisma.application.findUnique({
        where: { cycleId_userId: { cycleId: cycle.id, userId: existing.id } },
      });
      if (prior) throw new HttpError(409, "You have already applied for this cycle");
      await prisma.application.create({
        data: { cycleId: cycle.id, userId: existing.id, details: answers },
      });
      return NextResponse.json({ id: existing.id }, { status: 201 });
    }

    const hash = await bcrypt.hash(password, 12);
    const user = await prisma.$transaction(async (tx) => {
      const u = await tx.user.create({ data: { ...profile, email, role, password: hash } });
      await tx.application.create({ data: { cycleId: cycle.id, userId: u.id, details: answers } });
      return u;
    });
    return NextResponse.json({ id: user.id }, { status: 201 });
  });
}
