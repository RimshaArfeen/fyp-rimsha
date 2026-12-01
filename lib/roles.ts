// lib/roles.ts
import type { Role } from "./auth";

export function homeFor(role: Role | string | undefined): string {
  if (role === "coordinator") return "/coordinator";
  if (role === "teacher") return "/supervisor";
  return "/dashboard";
}