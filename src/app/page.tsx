import { Dashboard } from "@/components/dashboard";
import { getRecentActivity } from "@/lib/queries";

export default async function DashboardPage() {
  return <Dashboard activity={await getRecentActivity()} />;
}
