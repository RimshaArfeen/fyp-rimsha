// prisma/purge.ts  DELETES EVERY RECORD.
// CONFIRM_PURGE=yes npx tsx prisma/purge.ts
import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function purge() {
  if (process.env.CONFIRM_PURGE !== "yes" || process.env.NODE_ENV === "production")
    throw new Error("Refusing to purge. Set CONFIRM_PURGE=yes (never in production).");

  // children first, so required relations are never broken
  await prisma.feedbackReply.deleteMany();
  await prisma.feedback.deleteMany();
  await prisma.message.deleteMany();
  await prisma.task.deleteMany();
  await prisma.submission.deleteMany();
  await prisma.milestone.deleteMany();
  await prisma.supervisorRequest.deleteMany();
  await prisma.invite.deleteMany();
  await prisma.joinRequest.deleteMany();
  await prisma.project.deleteMany();
  await prisma.teamMember.deleteMany();
  await prisma.team.deleteMany();
  await prisma.application.deleteMany();
  await prisma.milestoneTemplate.deleteMany();
  await prisma.cycle.deleteMany();
  await prisma.user.deleteMany();
  console.log("Database is clean");
}

purge()
  .catch((e) => {
    console.error(e.message);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
