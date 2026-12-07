// prisma/create-coordinator.ts
// Creates a coordinator WITHOUT wiping data (use this in production instead of the seed).
// COORD_EMAIL=you@uni.edu COORD_PASSWORD='long-password' COORD_NAME='Your Name' npm run create:coordinator
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.COORD_EMAIL?.trim().toLowerCase();
  const password = process.env.COORD_PASSWORD;
  const name = process.env.COORD_NAME ?? "FYP Coordinator";
  if (!email || !password || password.length < 10)
    throw new Error("Set COORD_EMAIL and COORD_PASSWORD (10+ characters)");
  if (await prisma.user.findUnique({ where: { email } }))
    throw new Error("A user with this email already exists");

  await prisma.user.create({
    data: { email, name, role: "coordinator", password: await bcrypt.hash(password, 12) },
  });
  console.log(`Coordinator created: ${email}`);
}

main()
  .catch((e) => {
    console.error(e.message);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
