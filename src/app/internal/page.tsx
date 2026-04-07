import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { Clock, AlertTriangle, CheckCircle2, Send } from "lucide-react";

export default async function InternalDashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/auth/signin");

  const departmentId = session.user.departmentId;
  if (!departmentId) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">
          Your account is not assigned to a department. Please contact your administrator.
        </p>
      </div>
    );
  }

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [totalPending, urgentItems, paidThisMonth, awaitingFinance] = await Promise.all([
    prisma.paymentRequest.count({
      where: { departmentId, status: { in: ["PENDING_SUBMISSION", "SUBMITTED"] } },
    }),
    prisma.paymentRequest.count({
      where: { departmentId, isUrgent: true, status: { notIn: ["PAID"] } },
    }),
    prisma.paymentRecord.aggregate({
      where: {
        paymentRequest: { departmentId },
        paidAt: { gte: startOfMonth },
      },
      _sum: { actualAmount: true },
    }),
    prisma.paymentRequest.count({
      where: { departmentId, status: "SENT_TO_FINANCE" },
    }),
  ]);

  const paidAmount = paidThisMonth._sum.actualAmount ?? 0;

  const recentRequests = await prisma.paymentRequest.findMany({
    where: { departmentId },
    include: { payee: true },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-muted-foreground">Overview of your department&apos;s payment requests</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Total Pending"
          value={totalPending.toString()}
          icon={Clock}
          color="bg-blue-50 text-blue-700"
        />
        <KpiCard
          title="Urgent Items"
          value={urgentItems.toString()}
          icon={AlertTriangle}
          color="bg-red-50 text-red-700"
        />
        <KpiCard
          title="Paid This Month"
          value={formatCurrency(Number(paidAmount))}
          icon={CheckCircle2}
          color="bg-green-50 text-green-700"
        />
        <KpiCard
          title="Awaiting Finance"
          value={awaitingFinance.toString()}
          icon={Send}
          color="bg-purple-50 text-purple-700"
        />
      </div>

      {/* Recent Requests */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Requests</CardTitle>
        </CardHeader>
        <CardContent>
          {recentRequests.length === 0 ? (
            <p className="text-muted-foreground text-sm text-center py-4">No payment requests yet.</p>
          ) : (
            <div className="space-y-2">
              {recentRequests.map((r) => (
                <div key={r.id} className="flex items-center justify-between p-3 rounded-lg border bg-gray-50">
                  <div>
                    <p className="font-medium text-sm">
                      {r.payee?.fullName ?? r.payee?.companyName ?? "Pending Payee"}
                    </p>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium">{formatCurrency(Number(r.estimatedAmount))}</p>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                      r.status === "PAID" ? "bg-green-100 text-green-700" :
                      r.status === "PENDING_SUBMISSION" ? "bg-gray-100 text-gray-700" :
                      "bg-blue-100 text-blue-700"
                    }`}>
                      {r.status.replace(/_/g, " ")}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function KpiCard({
  title,
  value,
  icon: Icon,
  color,
}: {
  title: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold mt-1">{value}</p>
          </div>
          <div className={`p-3 rounded-lg ${color}`}>
            <Icon className="w-5 h-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
