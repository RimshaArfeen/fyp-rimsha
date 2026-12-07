import "../../components/student/student-animations.css";
import { requirePageUser } from "../../lib/page-auth";
import { StageProvider } from "../../lib/stage";
import { SupervisorStoreProvider } from "../../lib/supervisor-store";
import SupervisorSidebar from "../../components/SupervisorSidebar";
import SidebarShell from "../../components/SidebarShell";
import ThemeScript from "../../components/ThemeScript";
import ApplyGuard from "../../components/ApplyGuard";

export default async function SupervisorLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser("teacher");

  return (
    <>
      <ThemeScript />
      <StageProvider>
        <SupervisorStoreProvider>
          <SidebarShell sidebar={<SupervisorSidebar />}>
            <ApplyGuard role="teacher" email={user.email}>{children}</ApplyGuard>
          </SidebarShell>
        </SupervisorStoreProvider>
      </StageProvider>
    </>
  );
}