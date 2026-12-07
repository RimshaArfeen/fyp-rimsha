# How to apply

1. Commit or back up your project and database.
2. Copy everything in this zip (except this file) into the project root, replacing files.
3. Delete the files listed below, including middleware.ts (replaced by proxy.ts).
4. Add /uploads to .gitignore.
5. Development database only (the seed WIPES all data): npm install, npm run db:push, npm run db:seed
6. npm run typecheck, then npm run build.
7. Clear cookies for localhost:3000.

## Delete
- middleware.ts
- app/api/auth/signup/route.ts
- app/api/feedback/[id]/route.ts
- app/api/projects/route.ts
- app/api/teams/[id]/invites/[UserId]/route.ts
- app/api/teams/[id]/invites/route.ts
- app/api/teams/[id]/join-requests/[joineeId]/route.ts
- app/api/teams/[id]/members/[userId]/route.ts
- app/api/teams/mine/invites/mine/route.ts
- lib/fyp-cycle.ts
- lib/supervisor-requests.ts
- lib/team-auth.ts
- lib/team-service.ts

## Changed or new
- app/(coordinator)/layout.tsx
- app/(student)/layout.tsx
- app/(student)/my-team/page.tsx
- app/(student)/teams/page.tsx
- app/(supervisor)/layout.tsx
- app/(supervisor)/supervisor/requests/page.tsx
- app/api/me/state/route.ts
- app/api/milestones/[id]/submissions/route.ts
- app/api/session/clear/route.ts
- app/api/student/dashboard/route.ts
- app/api/submissions/[id]/file/route.ts
- app/api/supervisor/dashboard/route.ts
- app/api/supervisor/requests/route.ts
- app/api/teams/mine/invites/[id]/route.ts
- app/login/page.tsx
- lib/auth.ts
- lib/membership.ts
- lib/page-auth.ts
- lib/stage.tsx
- lib/storage.ts
- package.json
- prisma/create-coordinator.ts
- prisma/purge.ts
- prisma/schema.prisma
- prisma/seed.ts
- proxy.ts
- types/next-auth.d.ts
