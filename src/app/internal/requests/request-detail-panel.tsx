"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/shared/status-badge";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import { X, ExternalLink, AlertTriangle, Send } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { buildFormUrl } from "@/lib/form-token";

interface Props {
  request: any;
  onClose: () => void;
  onRefresh: () => void;
  isInternalUser?: boolean;
  isFinanceUser?: boolean;
}

export default function RequestDetailPanel({
  request,
  onClose,
  onRefresh,
  isInternalUser,
  isFinanceUser,
}: Props) {
  const [urgentDeadline, setUrgentDeadline] = useState("");
  const [showUrgentInput, setShowUrgentInput] = useState(false);
  const [loading, setLoading] = useState(false);
  const [holdNote, setHoldNote] = useState("");
  const [showHoldInput, setShowHoldInput] = useState(false);

  const formUrl = request.formToken
    ? `${process.env.NEXT_PUBLIC_APP_URL || ""}/form/${request.formToken}`
    : null;

  const doAction = async (action: string, extra?: Record<string, unknown>) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/requests/${request.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Action failed");
      }
      toast({ title: "Success", description: "Request updated successfully." });
      onRefresh();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-y-0 right-0 w-full sm:w-[560px] bg-white shadow-xl border-l z-40 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b">
        <h2 className="text-lg font-semibold">Request Details</h2>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="w-5 h-5" />
        </Button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Status */}
        <div className="flex items-center gap-3">
          <StatusBadge status={request.status} />
          {request.isUrgent && (
            <span className="inline-flex items-center gap-1 text-red-600 text-xs font-medium bg-red-50 px-2 py-1 rounded-full">
              <AlertTriangle className="w-3 h-3" /> URGENT
            </span>
          )}
        </div>

        {/* Basic Info */}
        <Section title="Request Information">
          <Row label="Description" value={request.description} />
          <Row label="Estimated Amount" value={formatCurrency(Number(request.estimatedAmount))} />
          <Row label="Department" value={request.department?.name} />
          <Row label="Created" value={formatDateTime(request.createdAt)} />
          {request.urgentDeadline && (
            <Row label="Urgent Deadline" value={formatDate(request.urgentDeadline)} />
          )}
        </Section>

        {/* Payee Info */}
        {request.payee ? (
          <Section title="Payee Information">
            {request.payee.entityType === "INDIVIDUAL" ? (
              <>
                <Row label="Full Name" value={request.payee.fullName} />
                <Row label="Email" value={request.payee.contactEmail} />
                <Row label="Phone" value={request.payee.contactPhone} />
                <Row label="Bank Name" value={request.payee.bankName} />
                <Row label="Account Holder" value={request.payee.accountHolderName} />
              </>
            ) : (
              <>
                <Row label="Company Name" value={request.payee.companyName} />
                <Row label="BRN" value={request.payee.brn} />
                <Row label="SST Number" value={request.payee.sstNumber ?? "—"} />
                <Row label="Email" value={request.payee.contactEmail} />
                <Row label="Phone" value={request.payee.contactPhone} />
                <Row label="Bank Name" value={request.payee.bankName} />
                <Row label="Account Holder" value={request.payee.accountHolderName} />
              </>
            )}
          </Section>
        ) : (
          <Section title="Payee Information">
            <p className="text-sm text-muted-foreground">
              Awaiting payee submission.
            </p>
            {formUrl && (
              <div className="mt-2">
                <Label className="text-xs text-muted-foreground">Shareable Form Link</Label>
                <div className="flex items-center gap-2 mt-1">
                  <Input value={formUrl} readOnly className="text-xs" />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      navigator.clipboard.writeText(formUrl);
                      toast({ title: "Copied!", description: "Form link copied to clipboard." });
                    }}
                  >
                    Copy
                  </Button>
                </div>
                {request.formExpiresAt && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Expires: {formatDate(request.formExpiresAt)}
                  </p>
                )}
              </div>
            )}
          </Section>
        )}

        {/* Invoices */}
        {request.invoices?.length > 0 && (
          <Section title="Invoices">
            {request.invoices.map((inv: any) => (
              <div key={inv.id} className="flex items-center justify-between py-2 border-b last:border-0">
                <span className="text-sm">{inv.fileName}</span>
                <a
                  href={inv.googleDriveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary text-sm hover:underline flex items-center gap-1"
                >
                  View <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ))}
          </Section>
        )}

        {/* Payment Schedule */}
        {request.paymentSchedule && (
          <Section title="Payment Schedule">
            <Row label="Payment Cycle" value={request.paymentSchedule.paymentCycle} />
            <Row
              label="Expected Payment Date"
              value={formatDate(request.paymentSchedule.expectedPaymentDate)}
            />
            {request.paymentSchedule.note && (
              <Row label="Note" value={request.paymentSchedule.note} />
            )}
          </Section>
        )}

        {/* Payment Record */}
        {request.paymentRecord && (
          <Section title="Payment Record">
            <Row label="Paid At" value={formatDate(request.paymentRecord.paidAt)} />
            <Row label="Amount Paid" value={formatCurrency(Number(request.paymentRecord.actualAmount))} />
            <Row label="Reference" value={request.paymentRecord.paymentReference} />
          </Section>
        )}

        {/* Audit Log */}
        {request.auditLogs?.length > 0 && (
          <Section title="Activity Log">
            <div className="space-y-2">
              {request.auditLogs.map((log: any) => (
                <div key={log.id} className="text-xs text-muted-foreground flex items-start gap-2">
                  <span className="mt-0.5 w-1.5 h-1.5 rounded-full bg-gray-400 shrink-0 mt-1.5" />
                  <div>
                    <span className="font-medium text-gray-700">{log.action.replace(/_/g, " ")}</span>
                    {" · "}
                    {log.performer?.name ?? log.performer?.email ?? "System"}
                    {" · "}
                    {formatDateTime(log.performedAt)}
                  </div>
                </div>
              ))}
            </div>
          </Section>
        )}
      </div>

      {/* Actions */}
      <div className="border-t p-4 space-y-2">
        {isInternalUser && request.status === "SUBMITTED" && (
          <Button
            className="w-full"
            onClick={() => doAction("SEND_TO_FINANCE")}
            disabled={loading}
          >
            <Send className="w-4 h-4 mr-2" /> Send to Finance
          </Button>
        )}

        {isInternalUser && !request.isUrgent && request.status !== "PAID" && (
          <>
            {showUrgentInput ? (
              <div className="space-y-2">
                <Input
                  type="date"
                  placeholder="Urgent deadline"
                  value={urgentDeadline}
                  onChange={(e) => setUrgentDeadline(e.target.value)}
                />
                <div className="flex gap-2">
                  <Button
                    variant="destructive"
                    className="flex-1"
                    onClick={() => doAction("FLAG_URGENT", { urgentDeadline })}
                    disabled={loading}
                  >
                    Confirm Flag Urgent
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setShowUrgentInput(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                variant="outline"
                className="w-full text-red-600 border-red-200 hover:bg-red-50"
                onClick={() => setShowUrgentInput(true)}
              >
                <AlertTriangle className="w-4 h-4 mr-2" /> Flag as Urgent
              </Button>
            )}
          </>
        )}

        {isFinanceUser && request.status === "SENT_TO_FINANCE" && (
          <>
            {showHoldInput ? (
              <div className="space-y-2">
                <Input
                  placeholder="Reason for hold"
                  value={holdNote}
                  onChange={(e) => setHoldNote(e.target.value)}
                />
                <div className="flex gap-2">
                  <Button
                    variant="destructive"
                    className="flex-1"
                    onClick={() => doAction("HOLD", { note: holdNote })}
                    disabled={loading}
                  >
                    Confirm Hold
                  </Button>
                  <Button variant="outline" onClick={() => setShowHoldInput(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                variant="outline"
                className="w-full"
                onClick={() => setShowHoldInput(true)}
              >
                Put on Hold
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-gray-900 mb-3">{title}</h3>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function Row({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-gray-900">{value ?? "—"}</span>
    </div>
  );
}
