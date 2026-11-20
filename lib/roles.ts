// lib/roles.ts
export type Role = "student" | "teacher" | "coordinator";

export const homeFor = (role?: string) =>
  role === "coordinator" ? "/coordinator" : role === "teacher" ? "/supervisor" : "/dashboard";