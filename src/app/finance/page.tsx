import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { DollarSign, AlertTriangle, Clock, CheckCircle2 } from "lucide-react";

export default async function FinanceDashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/auth/signin");

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfYear = new Date(now.getFullYear(), 0, 1);

  const [totalPayableThisMonth, urgentCount, pendingApprovals, paidYtd] = await Promise.all([
    // Total estimated amounts not yet paid this month
    prisma.paymentRequest.aggregate({
      where: {
        status: { in: ["SENT_TO_FINANCE", "IN_REVIEW", "PAYMENT_SCHEDULED"] },
        createdAt: { gte: startOfMonth },
      },
      _sum: { estimatedAmount: true },
    }),
    prisma.paymentRequest.count({
      where: { isUrgent: true, status: { notIn: ["PAID"] } },
    }),
    prisma.paymentRequest.count({
      where: { status: { in: ["SENT_TO_FINANCE", "IN_REVIEW"] } },
    }),
    prisma.paymentRecord.aggregate({
      where: { paidAt: { gte: startOfYear } },
      _sum: { actualAmount: true },
    }),
  ]);

  const recentActivity = await prisma.auditLog.findMany({
    include: { performer: { select: { name: true } }, paymentRequest: { include: { payee: true } } },
    orderBy: { performedAt: "desc" },
    take: 10,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Finance Overview</h1>
        <p className="text-muted-foreground">All departments · Real-time payment status</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Total Payable This Month"
          value={formatCurrency(Number(totalPayableThisMonth._sum.estimatedAmount ?? 0))}
          icon={DollarSign}
          color="bg-blue-50 text-blue-700"
        />
        <KpiCard
          title="Urgent Items"
          value={urgentCount.toString()}
          icon={AlertTriangle}
          color="bg-red-50 text-red-700"
        />
        <KpiCard
          title="Pending Approvals"
          value={pendingApprovals.toString()}
          icon={Clock}
          color="bg-yellow-50 text-yellow-700"
        />
        <KpiCard
          title="Paid YTD"
          value={formatCurrency(Number(paidYtd._sum.actualAmount ?? 0))}
          icon={CheckCircle2}
          color="bg-green-50 text-green-700"
        />
      </div>

      {/* Recent Activity */}
      <Card>
        <div className="p-6 border-b">
          <h2 className="text-base font-semibold">Recent Activity</h2>
        </div>
        <CardContent className="p-0">
          {recentActivity.length === 0 ? (
            <p className="text-center py-8 text-muted-foreground text-sm">No recent activity.</p>
          ) : (
            <div className="divide-y">
              {recentActivity.map((log) => (
                <div key={log.id} className="px-6 py-3 flex items-center justify-between text-sm">
                  <div>
                    <span className="font-medium">{log.action.replace(/_/g, " ")}</span>
                    {log.paymentRequest && (
                      <span className="text-muted-foreground">
                        {" — "}
                        {log.paymentRequest.payee?.fullName ??
                          log.paymentRequest.payee?.companyName ??
                          log.paymentRequest.description}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {log.performer?.name ?? "System"} ·{" "}
                    {new Date(log.performedAt).toLocaleString("en-MY", {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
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
