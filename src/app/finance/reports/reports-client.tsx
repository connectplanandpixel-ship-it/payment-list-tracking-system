"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge } from "@/components/shared/status-badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Download } from "lucide-react";

export default function ReportsClient() {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/requests?month=${month}`);
      const data = await res.json();
      setRequests(data.requests ?? []);
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const exportData = (format: "csv" | "xlsx") => {
    const url = `/api/finance/export?month=${month}&format=${format}`;
    window.open(url, "_blank");
  };

  const paidRequests = requests.filter((r) => r.status === "PAID");
  const totalPaid = paidRequests.reduce(
    (sum, r) => sum + Number(r.paymentRecord?.actualAmount ?? r.estimatedAmount),
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
          <p className="text-muted-foreground text-sm">Payment history and export</p>
        </div>
        <div className="flex items-center gap-2">
          <Input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="w-auto"
          />
          <Button variant="outline" onClick={() => exportData("csv")}>
            <Download className="w-4 h-4 mr-2" /> CSV
          </Button>
          <Button variant="outline" onClick={() => exportData("xlsx")}>
            <Download className="w-4 h-4 mr-2" /> Excel
          </Button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-lg border p-4">
          <p className="text-sm text-muted-foreground">Total Requests</p>
          <p className="text-2xl font-bold">{requests.length}</p>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <p className="text-sm text-muted-foreground">Paid This Month</p>
          <p className="text-2xl font-bold">{paidRequests.length}</p>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <p className="text-sm text-muted-foreground">Total Amount Paid</p>
          <p className="text-2xl font-bold">{formatCurrency(totalPaid)}</p>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg border overflow-x-auto">
        {loading ? (
          <div className="p-8 text-center text-muted-foreground">Loading...</div>
        ) : requests.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">No data for selected month.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-600">#</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Payee</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Department</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Description</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Est. Amount</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Actual Amount</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Status</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Payment Date</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {requests.map((r, i) => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-500">{i + 1}</td>
                  <td className="px-4 py-3 font-medium">
                    {r.payee?.fullName ?? r.payee?.companyName ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{r.department?.name}</td>
                  <td className="px-4 py-3 text-gray-600 max-w-xs truncate">{r.description}</td>
                  <td className="px-4 py-3">{formatCurrency(Number(r.estimatedAmount))}</td>
                  <td className="px-4 py-3">
                    {r.paymentRecord
                      ? formatCurrency(Number(r.paymentRecord.actualAmount))
                      : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {r.paymentRecord ? formatDate(r.paymentRecord.paidAt) : "—"}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {r.paymentRecord?.paymentReference ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
