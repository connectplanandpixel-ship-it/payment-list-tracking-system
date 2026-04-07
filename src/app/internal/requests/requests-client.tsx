"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge } from "@/components/shared/status-badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { AlertTriangle, Eye } from "lucide-react";
import RequestDetailPanel from "./request-detail-panel";
import type { Session } from "next-auth";

interface Props {
  session: Session;
}

export default function RequestsClient({ session }: Props) {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);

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

  const selectedRequest = requests.find((r) => r.id === selectedId);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Payment Requests</h1>
        <Input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="w-auto"
        />
      </div>

      <div className="bg-white rounded-lg border overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-muted-foreground">Loading...</div>
        ) : requests.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            No payment requests for this month.
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-600">#</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Payee</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Type</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Amount</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Submitted</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Status</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Urgent</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {requests.map((r, i) => (
                <tr
                  key={r.id}
                  className="hover:bg-gray-50 cursor-pointer"
                  onClick={() => setSelectedId(r.id)}
                >
                  <td className="px-4 py-3 text-gray-500">{i + 1}</td>
                  <td className="px-4 py-3 font-medium">
                    {r.payee?.fullName ?? r.payee?.companyName ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{r.payee?.entityType ?? "—"}</td>
                  <td className="px-4 py-3">{formatCurrency(Number(r.estimatedAmount))}</td>
                  <td className="px-4 py-3 text-gray-600">{formatDate(r.createdAt)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-4 py-3">
                    {r.isUrgent && (
                      <span className="inline-flex items-center gap-1 text-red-600 text-xs font-medium">
                        <AlertTriangle className="w-3 h-3" /> Urgent
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); setSelectedId(r.id); }}>
                      <Eye className="w-4 h-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selectedRequest && (
        <RequestDetailPanel
          request={selectedRequest}
          onClose={() => setSelectedId(null)}
          onRefresh={fetchRequests}
          isInternalUser
        />
      )}
    </div>
  );
}
