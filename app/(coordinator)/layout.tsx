// app/(coordinator)/layout.tsx
import "../../components/student/student-animations.css";
import { requirePageUser } from "../../lib/page-auth";
import CoordinatorSidebar from "../../components/CoordinatorSidebar";
import SidebarShell from "../../components/SidebarShell";
import ThemeScript from "../../components/ThemeScript";

export default async function CoordinatorLayout({ children }: { children: React.ReactNode }) {
  await requirePageUser("coordinator");
  return (
    <>
      <ThemeScript />
      <SidebarShell sidebar={<CoordinatorSidebar />}>{children}</SidebarShell>
    </>
  );
}
