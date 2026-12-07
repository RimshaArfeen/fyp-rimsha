

// app/api/supervisor/me/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "../../../../lib/prisma";
import { handle, requireUser, parse, HttpError } from "../../../../lib/api";

const select = {
  name: true,
  email: true,
  role: true,
  contact: true,
  university: true,
  department: true,
  designation: true,
  employeeId: true,
  city: true,
  country: true,
  githubLink: true,
  linkedinProfile: true,
  portfolioLink: true,
  researchAreas: true,
  supervisionDomains: true,
  publications: true,
  maxProjects: true,
} as const;

/** "https://github.com/me/" -> "github.com/me" ("" -> null) */
const link = z
  .string()
  .trim()
  .max(200)
  .transform((v) => v.replace(/^https?:\/\//i, "").replace(/\/+$/, ""))
  .transform((v) => (v === "" ? null : v));

const text = (max: number) =>
  z.string().trim().max(max).transform((v) => (v === "" ? null : v));

const list = (maxItems: number, maxLen: number) =>
  z
    .array(z.string().trim().min(1).max(maxLen))
    .max(maxItems)
    .transform((a) => [...new Map(a.map((s) => [s.toLowerCase(), s])).values()]); // case-insensitive dedupe

const Body = z.object({
  name: z.string().trim().min(2, "Name is too short").max(80).optional(),
  phone: text(30).optional(),
  university: text(120).optional(),
  department: text(80).optional(),
  designation: text(80).optional(),
  employeeId: text(30).optional(),
  city: text(60).optional(),
  country: text(60).optional(),
  github: link.optional(),
  linkedin: link.optional(),
  portfolio: link.optional(),
  researchAreas: list(20, 50).optional(),
  supervisionDomains: list(20, 50).optional(),
  publications: list(30, 300).optional(),
  maxProjects: z
    .number()
    .int("Capacity must be a whole number")
    .min(1, "Capacity must be at least 1")
    .max(20, "Capacity cannot exceed 20")
    .optional(),
});

type Row = Awaited<ReturnType<typeof load>>;

async function load(userId: string) {
  const row = await prisma.user.findUnique({ where: { id: userId }, select });
  if (!row) throw new HttpError(404, "User not found");
  const [active, pending] = await Promise.all([
    prisma.project.count({ where: { supervisorId: userId, status: "APPROVED", cycle: { isActive: true } } }),
    prisma.supervisorRequest.count({ where: { supervisorId: userId, status: "PENDING", project: { cycle: { isActive: true } } } }),
  ]);
  return { row, active, pending };
}

function toProfile({ row, active, pending }: Row) {
  return {
    name: row.name,
    email: row.email,
    role: row.role,
    phone: row.contact,
    university: row.university,
    department: row.department,
    designation: row.designation,
    employeeId: row.employeeId,
    city: row.city,
    country: row.country,
    github: row.githubLink,
    linkedin: row.linkedinProfile,
    portfolio: row.portfolioLink,
    researchAreas: row.researchAreas ?? [],
    supervisionDomains: row.supervisionDomains ?? [],
    publications: row.publications ?? [],
    maxProjects: row.maxProjects ?? 5,
    activeProjects: active,
    pendingProjects: pending,
  };
}

export function GET() {
  return handle(async () => {
    const user = await requireUser("teacher");
    return NextResponse.json(toProfile(await load(user.id)));
  });
}

export function PATCH(req: Request) {
  return handle(async () => {
    const user = await requireUser("teacher");
    const d = parse(Body, await req.json().catch(() => null));

    // can't set capacity below what the supervisor already has
    if (d.maxProjects !== undefined) {
      const used = await prisma.project.count({
        where: { supervisorId: user.id, status: "APPROVED", cycle: { isActive: true } },
      });
      if (d.maxProjects < used)
        throw new HttpError(400, `You already supervise ${used} project${used === 1 ? "" : "s"}, so capacity cannot be lower`);
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(d.name !== undefined && { name: d.name }),
        ...(d.phone !== undefined && { contact: d.phone }),
        ...(d.university !== undefined && { university: d.university }),
        ...(d.department !== undefined && { department: d.department }),
        ...(d.designation !== undefined && { designation: d.designation }),
        ...(d.employeeId !== undefined && { employeeId: d.employeeId }),
        ...(d.city !== undefined && { city: d.city }),
        ...(d.country !== undefined && { country: d.country }),
        ...(d.github !== undefined && { githubLink: d.github }),
        ...(d.linkedin !== undefined && { linkedinProfile: d.linkedin }),
        ...(d.portfolio !== undefined && { portfolioLink: d.portfolio }),
        ...(d.researchAreas !== undefined && { researchAreas: d.researchAreas }),
        ...(d.supervisionDomains !== undefined && { supervisionDomains: d.supervisionDomains }),
        ...(d.publications !== undefined && { publications: d.publications }),
        ...(d.maxProjects !== undefined && { maxProjects: d.maxProjects }),
      },
    });

    return NextResponse.json(toProfile(await load(user.id)));
  });
}