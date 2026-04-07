"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { StatusBadge } from "@/components/shared/status-badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { AlertTriangle } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import type { Session } from "next-auth";

interface Props {
  session: Session;
}

export default function PendingWorkflowClient({ session }: Props) {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [sending, setSending] = useState(false);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/requests?status=SENT_TO_FINANCE");
      const data = await res.json();
      setRequests(data.requests ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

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
    setSending(true);
    try {
      const res = await fetch("/api/finance/send-to-management", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestIds: Array.from(checked) }),
      });
      if (!res.ok) throw new Error("Failed");
      toast({ title: "Sent to Management", description: `${checked.size} request(s) forwarded.` });
      fetchRequests();
    } catch {
      toast({ title: "Error", description: "Failed to send.", variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pending Review</h1>
          <p className="text-muted-foreground text-sm">
            Requests sent by departments for finance review
          </p>
        </div>
        {checked.size > 0 && (
          <Button onClick={sendToManagement} disabled={sending}>
            Send {checked.size} to Management
          </Button>
        )}
      </div>

      <div className="bg-white rounded-lg border overflow-x-auto">
        {loading ? (
          <div className="p-8 text-center text-muted-foreground">Loading...</div>
        ) : requests.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">No requests pending review.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-4 py-3 text-left w-8">
                  <Checkbox
                    checked={checked.size === requests.length && requests.length > 0}
                    onCheckedChange={(v) =>
                      setChecked(v ? new Set(requests.map((r) => r.id)) : new Set())
                    }
                  />
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">#</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Payee</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Type</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Department</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Amount</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Purpose</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Urgent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {requests.map((r, i) => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <Checkbox
                      checked={checked.has(r.id)}
                      onCheckedChange={() => toggleCheck(r.id)}
                    />
                  </td>
                  <td className="px-4 py-3 text-gray-500">{i + 1}</td>
                  <td className="px-4 py-3 font-medium">
                    {r.payee?.fullName ?? r.payee?.companyName ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{r.payee?.entityType ?? "—"}</td>
                  <td className="px-4 py-3 text-gray-600">{r.department?.name}</td>
                  <td className="px-4 py-3">{formatCurrency(Number(r.estimatedAmount))}</td>
                  <td className="px-4 py-3 text-gray-600 max-w-xs truncate">{r.description}</td>
                  <td className="px-4 py-3">
                    {r.isUrgent && (
                      <span className="inline-flex items-center gap-1 text-red-600 text-xs">
                        <AlertTriangle className="w-3 h-3" /> Urgent
                        {r.urgentDeadline && ` · ${formatDate(r.urgentDeadline)}`}
                      </span>
                    )}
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
