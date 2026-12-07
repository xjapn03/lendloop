import { isClerkServerConfigured, isConvexConfigured } from "@/lib/env";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { SetupNotice } from "@/components/ui/setup-notice";

export const dynamic = "force-dynamic";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  if (!isClerkServerConfigured || !isConvexConfigured) {
    return (
      <div className="container-page py-10">
        <SetupNotice />
      </div>
    );
  }

  return <DashboardShell>{children}</DashboardShell>;
}
