// lib/auth.ts
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import { loginSchema } from "./validations";
import { clearFailures, isLocked, recordFailure } from "./rate-limit";

import type { Role } from "./roles";

function isRole(value: string): value is Role {
  return value === "student" || value === "teacher" || value === "coordinator";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      async authorize(raw, request) {
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) return null;

        // email + IP: one attacker cannot lock a real user out from everywhere
        const ip = request?.headers?.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
        const key = `${parsed.data.email}|${ip}`;
        if (isLocked(key)) return null; // the login page shows the normal "invalid" message

        const user = await prisma.user.findUnique({
          where: { email: parsed.data.email },
        });
        if (!user || user.isActive === false) {
          recordFailure(key);
          return null;
        }

        const passwordOk = await bcrypt.compare(parsed.data.password, user.password);
        if (!passwordOk) {
          recordFailure(key);
          return null;
        }

        // Narrow Prisma's plain `string` role to the union type
        if (!isRole(user.role)) return null;

        clearFailures(key);
        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id as string;
      session.user.role = token.role as Role;
      return session;
    },
  },
});
