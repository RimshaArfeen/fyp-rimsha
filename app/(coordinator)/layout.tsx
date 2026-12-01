// app/(coordinator)/layout.tsx
import { redirect } from "next/navigation";
import { auth } from "../../lib/auth";

export default async function CoordinatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?next=/coordinator");
  if (session.user.role !== "coordinator") redirect("/post-login");
  return <>{children}</>;
}