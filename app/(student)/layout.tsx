import "../../components/student/student-animations.css";
import { StageProvider } from "../../lib/stage";
import { ProjectStoreProvider } from "../../lib/project-store";
import Sidebar from "../../components/PlusSidebar";
import SidebarShell from "../../components/SidebarShell";
import { requirePageUser } from "../../lib/page-auth";

export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Redirects to /login, /pending or the right dashboard before anything renders.
  const user = await requirePageUser("student");

  return (
    <StageProvider>
      <ProjectStoreProvider>
        <SidebarShell sidebar={<Sidebar userName={user.name ?? ""} role="student" />}>
          {children}
        </SidebarShell>
      </ProjectStoreProvider>
    </StageProvider>
  );
}
