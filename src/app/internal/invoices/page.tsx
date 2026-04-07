import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { FileText, ExternalLink } from "lucide-react";

export default async function InvoicesPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/auth/signin");

  const departmentId = session.user.departmentId;
  if (!departmentId) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">No department assigned.</p>
      </div>
    );
  }

  const invoices = await prisma.invoice.findMany({
    where: { paymentRequest: { departmentId } },
    include: {
      paymentRequest: {
        include: { payee: true },
      },
    },
    orderBy: { uploadedAt: "desc" },
  });

  // Group by month
  const grouped: Record<string, typeof invoices> = {};
  for (const inv of invoices) {
    const d = new Date(inv.uploadedAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(inv);
  }

  const monthLabels: Record<string, string> = {
    "01": "January", "02": "February", "03": "March", "04": "April",
    "05": "May", "06": "June", "07": "July", "08": "August",
    "09": "September", "10": "October", "11": "November", "12": "December",
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Invoices</h1>

      {Object.keys(grouped).length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">No invoices yet.</div>
      ) : (
        Object.entries(grouped)
          .sort((a, b) => b[0].localeCompare(a[0]))
          .map(([monthKey, invs]) => {
            const [year, mon] = monthKey.split("-");
            return (
              <div key={monthKey}>
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                  {monthLabels[mon]} {year}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {invs.map((inv) => (
                    <Card key={inv.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="shrink-0 w-8 h-8 bg-blue-100 rounded flex items-center justify-center">
                              <FileText className="w-4 h-4 text-blue-600" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-medium truncate">{inv.fileName}</p>
                              <p className="text-xs text-muted-foreground">
                                {inv.paymentRequest.payee?.fullName ??
                                  inv.paymentRequest.payee?.companyName ??
                                  "—"}
                              </p>
                            </div>
                          </div>
                          <a
                            href={inv.googleDriveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:text-primary/80 shrink-0"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        </div>
                        <p className="text-xs text-muted-foreground mt-2">
                          Uploaded {formatDate(inv.uploadedAt)}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })
      )}
    </div>
  );
}
