"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatCurrency, formatDate } from "@/lib/utils";
import { AlertTriangle } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { UserRole } from "@/generated/prisma";
import type { Session } from "next-auth";

interface Props {
  session: Session;
}

interface ScheduleRow {
  requestId: string;
  paymentCycle: string;
  expectedPaymentDate: string;
  note: string;
}

const PAYMENT_CYCLES = ["WEEKLY", "BIWEEKLY", "MONTHLY", "AD_HOC"];

export default function ApprovedWorkflowClient({ session }: Props) {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [schedules, setSchedules] = useState<Record<string, ScheduleRow>>({});
  const [saving, setSaving] = useState(false);

  const isManagement =
    session.user.role === UserRole.MANAGEMENT_USER ||
    session.user.role === UserRole.SUPER_ADMIN;

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/requests?status=IN_REVIEW");
      const data = await res.json();
      const reqs = data.requests ?? [];
      setRequests(reqs);
      // Initialize schedule rows
      const initial: Record<string, ScheduleRow> = {};
      for (const r of reqs) {
        initial[r.id] = {
          requestId: r.id,
          paymentCycle: r.paymentSchedule?.paymentCycle ?? "",
          expectedPaymentDate: r.paymentSchedule?.expectedPaymentDate
            ? r.paymentSchedule.expectedPaymentDate.split("T")[0]
            : "",
          note: r.paymentSchedule?.note ?? "",
        };
      }
      setSchedules(initial);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const updateSchedule = (id: string, field: keyof ScheduleRow, value: string) => {
    setSchedules((prev) => ({
      ...prev,
      [id]: { ...prev[id], [field]: value },
    }));
  };

  const approveAndSchedule = async () => {
    const schedulesToSave = Object.values(schedules).filter(
      (s) => s.paymentCycle && s.expectedPaymentDate
    );

    if (schedulesToSave.length === 0) {
      toast({
        title: "No schedules set",
        description: "Please set payment cycle and date for at least one request.",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/finance/schedule-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ schedules: schedulesToSave }),
      });
      if (!res.ok) throw new Error("Failed");
      toast({
        title: "Payments Scheduled",
        description: `${schedulesToSave.length} payment(s) approved and scheduled.`,
      });
      fetchRequests();
    } catch {
      toast({ title: "Error", description: "Failed to schedule payments.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  // Mark as Paid state
  const [paidData, setPaidData] = useState<Record<string, { ref: string; date: string; amount: string }>>({});
  const [markingPaid, setMarkingPaid] = useState<string | null>(null);

  const markAsPaid = async (requestId: string) => {
    const d = paidData[requestId];
    if (!d?.ref || !d?.date || !d?.amount) {
      toast({ title: "Fill all fields", description: "Reference, date, and amount required.", variant: "destructive" });
      return;
    }
    setMarkingPaid(requestId);
    try {
      const res = await fetch("/api/finance/mark-paid", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId,
          paymentReference: d.ref,
          paidAt: d.date,
          actualAmount: parseFloat(d.amount),
        }),
      });
      if (!res.ok) throw new Error("Failed");
      toast({ title: "Marked as Paid" });
      fetchRequests();
    } catch {
      toast({ title: "Error", description: "Failed to mark as paid.", variant: "destructive" });
    } finally {
      setMarkingPaid(null);
    }
  };

  // Fetch PAYMENT_SCHEDULED requests for finance to mark paid
  const [scheduledRequests, setScheduledRequests] = useState<any[]>([]);

  useEffect(() => {
    fetch("/api/requests?status=PAYMENT_SCHEDULED")
      .then((r) => r.json())
      .then((d) => setScheduledRequests(d.requests ?? []));
  }, []);

  return (
    <div className="space-y-8">
      {/* Management: Approve & Schedule */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Approved for Payment</h1>
            <p className="text-muted-foreground text-sm">
              {isManagement
                ? "Set payment cycle and expected date for each request"
                : "Requests approved by management"}
            </p>
          </div>
          {isManagement && requests.length > 0 && (
            <Button onClick={approveAndSchedule} disabled={saving}>
              {saving ? "Scheduling..." : "Approve & Schedule All"}
            </Button>
          )}
        </div>

        <div className="bg-white rounded-lg border overflow-x-auto">
          {loading ? (
            <div className="p-8 text-center text-muted-foreground">Loading...</div>
          ) : requests.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              No requests pending management approval.
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">#</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Payee</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Type</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Dept</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Purpose</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Amount (MYR)</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Urgent</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Deadline</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Payment Cycle</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Expected Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {requests.map((r, i) => (
                  <tr key={r.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-500">{i + 1}</td>
                    <td className="px-4 py-3 font-medium">
                      {r.payee?.fullName ?? r.payee?.companyName ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{r.payee?.entityType ?? "—"}</td>
                    <td className="px-4 py-3 text-gray-600">{r.department?.name}</td>
                    <td className="px-4 py-3 text-gray-600 max-w-xs truncate">{r.description}</td>
                    <td className="px-4 py-3">{formatCurrency(Number(r.estimatedAmount))}</td>
                    <td className="px-4 py-3">
                      {r.isUrgent && (
                        <AlertTriangle className="w-4 h-4 text-red-500" />
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {r.urgentDeadline ? formatDate(r.urgentDeadline) : "—"}
                    </td>
                    <td className="px-4 py-3">
                      {isManagement ? (
                        <Select
                          value={schedules[r.id]?.paymentCycle ?? ""}
                          onValueChange={(v) => updateSchedule(r.id, "paymentCycle", v)}
                        >
                          <SelectTrigger className="w-32 h-8 text-xs">
                            <SelectValue placeholder="Select..." />
                          </SelectTrigger>
                          <SelectContent>
                            {PAYMENT_CYCLES.map((c) => (
                              <SelectItem key={c} value={c}>{c}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <span>{r.paymentSchedule?.paymentCycle ?? "—"}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {isManagement ? (
                        <Input
                          type="date"
                          className="w-36 h-8 text-xs"
                          value={schedules[r.id]?.expectedPaymentDate ?? ""}
                          onChange={(e) =>
                            updateSchedule(r.id, "expectedPaymentDate", e.target.value)
                          }
                        />
                      ) : (
                        <span>
                          {r.paymentSchedule
                            ? formatDate(r.paymentSchedule.expectedPaymentDate)
                            : "—"}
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

      {/* Finance: Mark as Paid */}
      {scheduledRequests.length > 0 && (
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-4">Scheduled Payments — Mark as Paid</h2>
          <div className="space-y-3">
            {scheduledRequests.map((r) => (
              <div key={r.id} className="bg-white rounded-lg border p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium">
                      {r.payee?.fullName ?? r.payee?.companyName ?? "—"}
                    </p>
                    <p className="text-sm text-muted-foreground">{r.description}</p>
                    <p className="text-sm text-gray-700 mt-1">
                      Estimated: {formatCurrency(Number(r.estimatedAmount))} ·{" "}
                      {r.department?.name}
                    </p>
                    {r.paymentSchedule && (
                      <p className="text-xs text-muted-foreground">
                        Expected: {formatDate(r.paymentSchedule.expectedPaymentDate)} ·{" "}
                        {r.paymentSchedule.paymentCycle}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col gap-2 min-w-64">
                    <Input
                      placeholder="Payment Reference"
                      value={paidData[r.id]?.ref ?? ""}
                      onChange={(e) =>
                        setPaidData((prev) => ({
                          ...prev,
                          [r.id]: { ...prev[r.id], ref: e.target.value },
                        }))
                      }
                    />
                    <Input
                      type="date"
                      value={paidData[r.id]?.date ?? ""}
                      onChange={(e) =>
                        setPaidData((prev) => ({
                          ...prev,
                          [r.id]: { ...prev[r.id], date: e.target.value },
                        }))
                      }
                    />
                    <Input
                      type="number"
                      placeholder="Actual Amount (MYR)"
                      step="0.01"
                      value={paidData[r.id]?.amount ?? ""}
                      onChange={(e) =>
                        setPaidData((prev) => ({
                          ...prev,
                          [r.id]: { ...prev[r.id], amount: e.target.value },
                        }))
                      }
                    />
                    <Button
                      size="sm"
                      onClick={() => markAsPaid(r.id)}
                      disabled={markingPaid === r.id}
                    >
                      {markingPaid === r.id ? "Processing..." : "Mark as Paid"}
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
