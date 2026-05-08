import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/auth/require-admin";
import { AdminSidebar } from "@/components/ui-custom/admin-sidebar";

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { email } = await requireAdmin();

  return (
    <div className="flex min-h-screen">
      <AdminSidebar email={email} />
      <div className="flex flex-1 flex-col">{children}</div>
    </div>
  );
}
