"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { StatusBadge } from "@/components/shared/status-badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { AlertTriangle } from "lucide-react";
import RequestDetailPanel from "@/app/internal/requests/request-detail-panel";
import { toast } from "@/hooks/use-toast";
import type { Session } from "next-auth";

interface Props {
  session: Session;
}

const STATUSES = [
  "ALL",
  "PENDING_SUBMISSION",
  "SUBMITTED",
  "SENT_TO_FINANCE",
  "IN_REVIEW",
  "PAYMENT_SCHEDULED",
  "PAID",
  "ON_HOLD",
];

export default function FinanceRequestsClient({ session }: Props) {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });
  const [status, setStatus] = useState("ALL");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [sendingToMgmt, setSendingToMgmt] = useState(false);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ month });
      if (status !== "ALL") params.set("status", status);
      const res = await fetch(`/api/requests?${params}`);
      const data = await res.json();
      setRequests(data.requests ?? []);
      setChecked(new Set());
    } finally {
      setLoading(false);
    }
  }, [month, status]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const toggleCheck = (id: string) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const sendToManagement = async () => {
    if (checked.size === 0) return;
    setSendingToMgmt(true);
    try {
      const res = await fetch("/api/finance/send-to-management", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestIds: Array.from(checked) }),
      });
      if (!res.ok) throw new Error("Failed");
      toast({ title: "Sent to Management", description: `${checked.size} request(s) sent.` });
      fetchRequests();
    } catch {
      toast({ title: "Error", description: "Failed to send to management.", variant: "destructive" });
    } finally {
      setSendingToMgmt(false);
    }
  };

  const selectedRequest = requests.find((r) => r.id === selectedId);
  const eligibleForMgmt = requests.filter((r) => r.status === "SENT_TO_FINANCE");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 justify-between">
        <h1 className="text-2xl font-bold text-gray-900">All Payment Requests</h1>
        <div className="flex items-center gap-2 flex-wrap">
          <Input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="w-auto"
          />
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s === "ALL" ? "All Statuses" : s.replace(/_/g, " ")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {checked.size > 0 && (
            <Button onClick={sendToManagement} disabled={sendingToMgmt}>
              Send {checked.size} to Management
            </Button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-lg border overflow-x-auto">
        {loading ? (
          <div className="p-8 text-center text-muted-foreground">Loading...</div>
        ) : requests.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">No requests found.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-4 py-3 text-left w-8"></th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">#</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Payee</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Type</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Department</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Amount</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Date</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Status</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Urgent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {requests.map((r, i) => (
                <tr
                  key={r.id}
                  className="hover:bg-gray-50 cursor-pointer"
                  onClick={() => setSelectedId(r.id)}
                >
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    {r.status === "SENT_TO_FINANCE" && (
                      <Checkbox
                        checked={checked.has(r.id)}
                        onCheckedChange={() => toggleCheck(r.id)}
                      />
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-500">{i + 1}</td>
                  <td className="px-4 py-3 font-medium">
                    {r.payee?.fullName ?? r.payee?.companyName ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{r.payee?.entityType ?? "—"}</td>
                  <td className="px-4 py-3 text-gray-600">{r.department?.name}</td>
                  <td className="px-4 py-3">{formatCurrency(Number(r.estimatedAmount))}</td>
                  <td className="px-4 py-3 text-gray-600">{formatDate(r.createdAt)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-4 py-3">
                    {r.isUrgent && (
                      <span className="inline-flex items-center gap-1 text-red-600 text-xs">
                        <AlertTriangle className="w-3 h-3" /> Urgent
                      </span>
                    )}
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
          isFinanceUser
        />
      )}
    </div>
  );
}
