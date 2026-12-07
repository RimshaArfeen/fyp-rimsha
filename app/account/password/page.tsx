// app/account/password/page.tsx
import { redirect } from "next/navigation";
import { auth } from "../../../lib/auth";
import { homeFor } from "../../../lib/roles";
import PasswordForm from "./PasswordForm";

export const dynamic = "force-dynamic";

export default async function PasswordPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <PasswordForm backHref={homeFor(session.user.role)} />;
}
