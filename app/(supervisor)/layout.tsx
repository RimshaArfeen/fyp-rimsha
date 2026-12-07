import "../../components/student/student-animations.css";
import { requirePageUser } from "../../lib/page-auth";
import { StageProvider } from "../../lib/stage";
import { SupervisorStoreProvider } from "../../lib/supervisor-store";
import SupervisorSidebar from "../../components/SupervisorSidebar";
import SidebarShell from "../../components/SidebarShell";
import ThemeScript from "../../components/ThemeScript";

export default async function SupervisorLayout({ children }: { children: React.ReactNode }) {
  // Redirects to /login, /pending or the right dashboard before anything renders.
  await requirePageUser("teacher");

  return (
    <>
      <ThemeScript />
      <StageProvider>
        <SupervisorStoreProvider>
          <SidebarShell sidebar={<SupervisorSidebar />}>{children}</SidebarShell>
        </SupervisorStoreProvider>
      </StageProvider>
    </>
  );
}
