// app/api/apply/route.ts
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../../../lib/prisma";
import { handle, parse, HttpError, requireUser } from "../../../lib/api";

const bodySchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(8).max(72),
  role: z.enum(["student", "teacher"]),
  // student
  registrationNumber: z.string().trim().optional(),
  cgpa: z.number().min(0).max(4).optional(),
  skills: z.array(z.string().trim().max(50)).max(30).optional(),
  interestAreas: z.array(z.string().trim().max(50)).max(20).optional(),
  // teacher
  employeeId: z.string().trim().optional(),
  supervisionDomains: z.array(z.string().trim().max(50)).max(20).optional(),
  maxProjects: z.number().int().min(1).max(20).optional(),
  // free-form notes
  details: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(req: Request) {
  return handle(async () => {
    const data = parse(bodySchema, await req.json());

    const cycle = await prisma.cycle.findFirst({
      where: { isActive: true },
    });
    if (!cycle) throw new HttpError(409, "No active FYP cycle");
    if (cycle.phase !== "APPLICATIONS")
      throw new HttpError(409, "Applications are not open for the active cycle");

    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) throw new HttpError(409, "An account with this email already exists");

    const password = await bcrypt.hash(data.password, 10);
    const { details, ...fields } = data;

    const user = await prisma.$transaction(async (tx) => {
      const u = await tx.user.create({
        data: {
          name: fields.name,
          email: fields.email,
          password,
          role: fields.role,
          registrationNumber: fields.registrationNumber,
          cgpa: fields.cgpa,
          skills: fields.skills ?? [],
          interestAreas: fields.interestAreas ?? [],
          employeeId: fields.employeeId,
          supervisionDomains: fields.supervisionDomains ?? [],
          maxProjects: fields.maxProjects ?? 5,
        },
      });

      await tx.application.create({
        data: {
          cycleId: cycle.id,
          userId: u.id,
          status: "pending",
          details: (details ?? fields) as object,
        },
      });

      return u;
    });

    return NextResponse.json({ id: user.id, email: user.email });
  });
}