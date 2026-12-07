// prisma/seed.ts
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const day = (offset: number) => {
  const d = new Date();
  d.setUTCHours(12, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + offset);
  return d;
};
const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000);

async function main() {
  console.log("🌱 Starting seed...\n");

  // ---------- 0. Clean ----------
  console.log("🧹 Cleaning existing data...");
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
  console.log("✅ Cleaned\n");

  const passwordHash = await bcrypt.hash("password123", 12);

  // ---------- 1. Coordinator ----------
  console.log("🛡️  Creating coordinator...");
  const coordinator = await prisma.user.create({
    data: {
      email: "coordinator@university.edu",
      password: passwordHash,
      name: "FYP Coordinator",
      role: "coordinator",
      contact: "+92-300-0000000",
      department: "Computer Science",
      designation: "FYP Coordinator",
      isActive: true,
    },
  });
  console.log("✅ Created coordinator\n");

  // ---------- 2. Active cycle ----------
  console.log("📅 Creating active FYP cycle...");
  const cycle = await prisma.cycle.create({
    data: {
      name: "FYP 2026",
      // SEED_PHASE=TEAM_FORMATION npm run db:seed  → to demo team joining; default keeps the full demo
      phase: process.env.SEED_PHASE ?? "RUNNING",
      applicationDeadline: day(-60),
      teamFormationDeadline: day(-30),
      supervisorReviewDeadline: day(30),
      endDate: day(180),
      isActive: true,
      createdById: coordinator.id,
    },
  });
  console.log("✅ Created cycle\n");

  // ---------- 3. Students ----------
  console.log("👥 Creating students...");
  const rimsha = await prisma.user.create({
    data: {
      email: "rimsha.arfeen@university.edu",
      password: passwordHash,
      name: "Rimsha Arfeen",
      role: "student",
      contact: "+92-300-1111111",
      lastSeenAt: new Date(),
      registrationNumber: "BSCS-2022-001",
      program: "BSCS",
      semester: 8,
      cgpa: 3.85,
      enrolledCourses: ["Final Year Project", "Machine Learning", "Cloud Computing"],
      skills: ["Python", "React", "Node.js", "MongoDB", "Prisma", "Next.js", "AI/ML"],
      interestAreas: ["Artificial Intelligence", "Full Stack Development", "Cloud Systems"],
      experienceLevel: "Advanced",
      githubLink: "github.com/RimshaArfeen",
      linkedinProfile: "linkedin.com/in/rimsha-arfeen",
    },
  });

  const marium = await prisma.user.create({
    data: {
      email: "marium@university.edu",
      password: passwordHash,
      name: "Marium",
      role: "student",
      contact: "+92-300-2222222",
      lastSeenAt: new Date(),
      registrationNumber: "BSCS-2022-002",
      program: "BSCS",
      semester: 8,
      cgpa: 3.72,
      enrolledCourses: ["Final Year Project", "Machine Learning", "Web Engineering"],
      skills: ["React", "TypeScript", "Tailwind CSS", "Figma"],
      interestAreas: ["Frontend Development", "UI/UX Design"],
      experienceLevel: "Intermediate",
      githubLink: "github.com/marium",
      linkedinProfile: "linkedin.com/in/marium",
    },
  });

  const sonia = await prisma.user.create({
    data: {
      email: "sonia@university.edu",
      password: passwordHash,
      name: "Sonia",
      role: "student",
      contact: "+92-300-3333333",
      registrationNumber: "BSCS-2022-003",
      program: "BSCS",
      semester: 8,
      cgpa: 3.65,
      enrolledCourses: ["Final Year Project", "Data Mining", "Software Engineering"],
      skills: ["Python", "Pandas", "SQL", "Data Visualization"],
      interestAreas: ["Data Science", "Analytics"],
      experienceLevel: "Intermediate",
      githubLink: "github.com/sonia",
      linkedinProfile: "linkedin.com/in/sonia",
    },
  });

  const anousha = await prisma.user.create({
    data: {
      email: "anousha@university.edu",
      password: passwordHash,
      name: "Anousha",
      role: "student",
      contact: "+92-300-4444444",
      registrationNumber: "BSCS-2022-004",
      program: "BSCS",
      semester: 8,
      cgpa: 3.9,
      enrolledCourses: ["Final Year Project", "Deep Learning", "Computer Vision"],
      skills: ["Python", "TensorFlow", "PyTorch", "OpenCV"],
      interestAreas: ["Deep Learning", "Computer Vision", "NLP"],
      experienceLevel: "Advanced",
      githubLink: "github.com/anousha",
      linkedinProfile: "linkedin.com/in/anousha",
    },
  });

  const ramsha = await prisma.user.create({
    data: {
      email: "ramsha@university.edu",
      password: passwordHash,
      name: "Ramsha",
      role: "student",
      contact: "+92-300-5555555",
      registrationNumber: "BSCS-2022-005",
      program: "BSCS",
      semester: 8,
      cgpa: 3.78,
      enrolledCourses: ["Final Year Project", "Web Engineering", "Database Systems"],
      skills: ["JavaScript", "Express.js", "PostgreSQL", "Docker"],
      interestAreas: ["Backend Development", "DevOps"],
      experienceLevel: "Intermediate",
      githubLink: "github.com/ramsha",
      linkedinProfile: "linkedin.com/in/ramsha",
    },
  });
  console.log("✅ Created 5 students\n");

  // ---------- 4. Supervisor ----------
  console.log("👨‍🏫 Creating supervisor...");
  const drShazia = await prisma.user.create({
    data: {
      email: "shazia@university.edu",
      password: passwordHash,
      name: "Dr. Shazia",
      role: "teacher",
      contact: "+92-321-9999999",
      employeeId: "EMP-CS-014",
      department: "Computer Science",
      designation: "Associate Professor",
      researchAreas: ["Artificial Intelligence", "Software Engineering", "Data Mining"],
      publications: [
        "A Survey on AI-Based Project Management Systems (2023)",
        "Agile Methodologies in Academic Projects (2022)",
      ],
      supervisionDomains: ["AI/ML", "Web Development", "Data Science", "Software Engineering"],
      maxProjects: 5,
    },
  });
  console.log("✅ Created supervisor\n");

  // ---------- 5. Approved applications (so ApplyGuard lets them in) ----------
  console.log("📝 Creating applications...");
  const students = [rimsha, marium, sonia, anousha, ramsha];
  for (const s of students) {
    await prisma.application.create({
      data: {
        cycleId: cycle.id,
        userId: s.id,
        status: "approved",
        details: { seeded: true, role: "student" },
        reviewedById: coordinator.id,
        reviewedAt: day(-50),
      },
    });
  }
  await prisma.application.create({
    data: {
      cycleId: cycle.id,
      userId: drShazia.id,
      status: "approved",
      details: { seeded: true, role: "teacher" },
      reviewedById: coordinator.id,
      reviewedAt: day(-50),
    },
  });
  console.log("✅ Applications approved\n");

  // ---------- 6. Team ----------
  console.log("👥 Creating team...");
  const team = await prisma.team.create({
    data: {
      name: "ProjectPulse Team",
      maxSize: 5,
      projectDomain: "Web Development",
      description:
        "Building a centralized platform for managing final year projects between students and supervisors.",
      skills: ["React", "Node.js", "MongoDB"],
      isOpen: true,
      supervisorStatus: "ACCEPTED",
      leadId: rimsha.id,
      cycleId: cycle.id,
    },
  });

  await prisma.teamMember.createMany({
    data: [
      { userId: rimsha.id, teamId: team.id, cycleId: cycle.id, role: "LEAD" },
      { userId: marium.id, teamId: team.id, cycleId: cycle.id, role: "MEMBER" },
      { userId: sonia.id, teamId: team.id, cycleId: cycle.id, role: "MEMBER" },
      { userId: anousha.id, teamId: team.id, cycleId: cycle.id, role: "MEMBER" },
    ],
  });
  console.log("✅ Created team with 4 members\n");

  // ---------- 7. Join request ----------
  await prisma.joinRequest.create({
    data: {
      requesterId: ramsha.id,
      teamId: team.id,
      message:
        "Hi Rimsha! I have strong backend and DevOps skills and would love to contribute to ProjectPulse. I can handle deployment and CI/CD.",
      status: "pending",
    },
  });

  // ---------- 8. Project (already approved) ----------
  const project = await prisma.project.create({
    data: {
      title: "ProjectPulse: Academic Project Management Platform",
      description:
        "A comprehensive web-based platform that connects students, teams, and supervisors in a unified ecosystem for managing final year projects.",
      timelineStart: day(-120),
      timelineEnd: day(120),
      status: "APPROVED",
      approvedAt: day(-110),
      teamId: team.id,
      cycleId: cycle.id,
      supervisorId: drShazia.id,
    },
  });

  // ---------- 9. Milestones ----------
  const proposalMilestone = await prisma.milestone.create({
    data: {
      title: "Project Proposal",
      description:
        "Submit initial project proposal with problem statement, objectives, scope, and proposed solution.",
      deadline: day(-90),
      status: "approved",
      projectId: project.id,
      assigneeIds: [rimsha.id, marium.id],
    },
  });
  const srsMilestone = await prisma.milestone.create({
    data: {
      title: "SRS Document",
      description:
        "Software Requirements Specification covering functional and non-functional requirements.",
      deadline: day(-55),
      status: "approved",
      projectId: project.id,
      assigneeIds: [marium.id],
    },
  });
  const designMilestone = await prisma.milestone.create({
    data: {
      title: "System Design & Architecture",
      description:
        "High-level and low-level design documents including database schema, API contracts, and UI wireframes.",
      deadline: day(-5),
      status: "revision",
      projectId: project.id,
      assigneeIds: [sonia.id, rimsha.id],
    },
  });
  await prisma.milestone.create({
    data: {
      title: "Final Implementation & Testing",
      description:
        "Complete implementation of all modules, unit testing, integration testing, and UAT.",
      deadline: day(60),
      status: "pending",
      projectId: project.id,
      assigneeIds: [anousha.id, rimsha.id, marium.id],
    },
  });

  // ---------- 10. Submissions ----------
  const proposalV1 = await prisma.submission.create({
    data: {
      fileName: "ProjectPulse_Proposal_v1.pdf",
      fileUrl: "/uploads/seed/ProjectPulse_Proposal_v1.pdf",
      version: 1,
      notes: "Initial draft of the proposal.",
      status: "revision",
      reviewedAt: day(-100),
      milestoneId: proposalMilestone.id,
      submittedById: rimsha.id,
      createdAt: day(-105),
    },
  });
  const proposalV2 = await prisma.submission.create({
    data: {
      fileName: "ProjectPulse_Proposal_v2.pdf",
      fileUrl: "/uploads/seed/ProjectPulse_Proposal_v2.pdf",
      version: 2,
      notes: "Revised proposal addressing supervisor feedback.",
      status: "approved",
      reviewedAt: day(-92),
      milestoneId: proposalMilestone.id,
      submittedById: rimsha.id,
      createdAt: day(-96),
    },
  });
  const srsSubmission = await prisma.submission.create({
    data: {
      fileName: "ProjectPulse_SRS_v1.pdf",
      fileUrl: "/uploads/seed/ProjectPulse_SRS_v1.pdf",
      version: 1,
      notes: "Complete SRS with use case diagrams and ERD.",
      status: "approved",
      reviewedAt: day(-58),
      milestoneId: srsMilestone.id,
      submittedById: marium.id,
      createdAt: day(-62),
    },
  });
  const designSubmission = await prisma.submission.create({
    data: {
      fileName: "ProjectPulse_Design_Doc_v1.pdf",
      fileUrl: "/uploads/seed/ProjectPulse_Design_Doc_v1.pdf",
      version: 1,
      notes: "Contains system architecture, database schema, and wireframes.",
      status: "revision",
      reviewedAt: day(-3),
      milestoneId: designMilestone.id,
      submittedById: sonia.id,
      createdAt: day(-7),
    },
  });

  // ---------- 11. Feedback ----------
  await prisma.feedback.create({
    data: {
      content:
        "The problem statement is well-articulated. However, the scope is too broad. Please narrow down to 2-3 core features.",
      inlineComments: [
        "Page 2, Section 2: Expand the fragmented communication issue.",
        "Page 4: Add a competitive analysis section.",
      ],
      resolved: true,
      projectId: project.id,
      milestoneId: proposalMilestone.id,
      submissionId: proposalV1.id,
      authorId: drShazia.id,
      createdAt: day(-100),
    },
  });
  await prisma.feedback.create({
    data: {
      content:
        "Much improved. Scope is now realistic and the timeline is achievable. Approved.",
      inlineComments: ["Page 3: Great tech stack justification."],
      resolved: true,
      projectId: project.id,
      milestoneId: proposalMilestone.id,
      submissionId: proposalV2.id,
      authorId: drShazia.id,
      createdAt: day(-92),
    },
  });
  await prisma.feedback.create({
    data: {
      content:
        "SRS is comprehensive. Add non-functional requirements around scalability and security.",
      inlineComments: [
        "Section 3.2: Specify expected concurrent user load.",
        "Section 4.1: Add JWT authentication flow diagram.",
      ],
      resolved: true,
      projectId: project.id,
      milestoneId: srsMilestone.id,
      submissionId: srsSubmission.id,
      authorId: drShazia.id,
      createdAt: day(-58),
    },
  });
  const designFeedback = await prisma.feedback.create({
    data: {
      content:
        "Database schema looks good but the API contract section needs more detail. Marking as revision required.",
      inlineComments: [
        "Page 8: Add pagination strategy for team listing.",
        "Page 12: Specify rate limiting approach.",
      ],
      resolved: false,
      projectId: project.id,
      milestoneId: designMilestone.id,
      submissionId: designSubmission.id,
      authorId: drShazia.id,
      createdAt: day(-3),
    },
  });
  await prisma.feedbackReply.create({
    data: {
      content:
        "Thank you, ma'am. We will add the request/response schemas and resubmit this week.",
      feedbackId: designFeedback.id,
      authorId: sonia.id,
      createdAt: day(-2),
    },
  });

  // ---------- 12. Tasks + chat ----------
  await prisma.task.createMany({
    data: [
      {
        title: "Write API request/response schemas",
        status: "pending",
        due: day(5),
        teamId: team.id,
        projectId: project.id,
        assignedToId: sonia.id,
      },
      {
        title: "Set up CI pipeline",
        status: "pending",
        due: day(14),
        teamId: team.id,
        projectId: project.id,
        assignedToId: marium.id,
      },
      {
        title: "Finalize ERD",
        status: "done",
        due: day(-20),
        teamId: team.id,
        projectId: project.id,
        assignedToId: anousha.id,
      },
    ],
  });

  await prisma.message.createMany({
    data: [
      { content: "Backend routes are ready for review.", teamId: team.id, authorId: marium.id, createdAt: minutesAgo(90) },
      { content: "Great. I will update the API docs today.", teamId: team.id, authorId: sonia.id, createdAt: minutesAgo(80) },
      { content: "Please resubmit the design doc once the schemas are in.", teamId: team.id, authorId: rimsha.id, createdAt: minutesAgo(60) },
    ],
  });

  console.log("═══════════════════════════════════════════════════════");
  console.log("✅ Seed completed successfully!");
  console.log("═══════════════════════════════════════════════════════");
  console.log("\n🔐 Password for every account: password123\n");
  console.log("   Coordinator: coordinator@university.edu");
  console.log("   Team lead:   rimsha.arfeen@university.edu");
  console.log("   Members:     marium@ / sonia@ / anousha@ university.edu");
  console.log("   No team:     ramsha@university.edu");
  console.log("   Supervisor:  shazia@university.edu");
  console.log("═══════════════════════════════════════════════════════\n");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });