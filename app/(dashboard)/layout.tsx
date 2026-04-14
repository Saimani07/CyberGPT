// app/(dashboard)/layout.tsx
// Protected layout — redirects to /login if unauthenticated

import { requireAuth } from "@/lib/auth/get-session";
import { DashboardShell } from "@/components/sidebar/dashboard-shell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAuth();

  return <DashboardShell user={user}>{children}</DashboardShell>;
}
