import "../../components/student/student-animations.css";
import SidebarShell from "../../components/SidebarShell";
import CoordinatorSidebar from "../../components/CoordinatorSidebar";

export default function CoordinatorLayout({ children }: { children: React.ReactNode }) {
  return <SidebarShell sidebar={<CoordinatorSidebar />}>{children}</SidebarShell>;
}
