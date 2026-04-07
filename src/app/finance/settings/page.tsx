import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default async function FinanceSettingsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/auth/signin");

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-muted-foreground">Finance notification configuration</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Email Notifications</CardTitle>
          <CardDescription>
            Notification groups are configured via environment variables. Contact your system
            administrator to update the following settings:
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3 text-sm">
            <div className="flex justify-between py-2 border-b">
              <span className="text-muted-foreground">Finance Group Email</span>
              <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">
                FINANCE_GROUP_EMAIL
              </span>
            </div>
            <div className="flex justify-between py-2 border-b">
              <span className="text-muted-foreground">Management Group Email</span>
              <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">
                MANAGEMENT_GROUP_EMAIL
              </span>
            </div>
            <div className="flex justify-between py-2 border-b">
              <span className="text-muted-foreground">Marketing Department Group</span>
              <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">
                DEPT_GROUP_MARKETING
              </span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-muted-foreground">Partnerships Department Group</span>
              <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">
                DEPT_GROUP_PARTNERSHIPS
              </span>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Form link expiry is controlled by{" "}
            <code className="bg-gray-100 px-1 py-0.5 rounded">FORM_LINK_EXPIRY_DAYS</code> (default:
            7 days).
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Notification Triggers</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm">
            {[
              "Vendor submits form → notify department user",
              "Department flags Urgent → notify Finance group",
              "Department sends to Finance → notify Finance group",
              "Finance sends to Management → notify Management group",
              "Management approves & schedules → notify Finance group",
              "Finance marks as Paid → notify department user",
              "Request put On Hold → notify department user",
              "Vendor form link expiring in 24h → notify department user",
            ].map((trigger) => (
              <li key={trigger} className="flex items-start gap-2">
                <span className="mt-1 w-1.5 h-1.5 rounded-full bg-green-500 shrink-0" />
                <span className="text-gray-700">{trigger}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
