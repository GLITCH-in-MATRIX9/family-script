import { redirect } from "next/navigation";

import AuthFrame from "@/app/components/auth/layout/AuthFrame";
import { auth } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const sessionResult = await auth.getSession();

  if (sessionResult.error) {
    throw new Error(
      `Could not verify the Neon Auth session (${sessionResult.error.status} ${sessionResult.error.code}).`,
    );
  }

  if (sessionResult.data?.user && sessionResult.data.session) {
    redirect("/candidate-dashboard");
  }

  return <AuthFrame>{children}</AuthFrame>;
}
