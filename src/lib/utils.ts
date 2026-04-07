import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { PaymentRequestStatus } from "@/generated/prisma";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number | string | null | undefined): string {
  if (amount == null) return "MYR —";
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  return new Intl.NumberFormat("en-MY", {
    style: "currency",
    currency: "MYR",
    minimumFractionDigits: 2,
  }).format(num);
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-MY", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleString("en-MY", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export const STATUS_LABELS: Record<PaymentRequestStatus, string> = {
  PENDING_SUBMISSION: "Pending Submission",
  SUBMITTED: "Submitted",
  SENT_TO_FINANCE: "Sent to Finance",
  IN_REVIEW: "In Review",
  PAYMENT_SCHEDULED: "Payment Scheduled",
  PAID: "Paid",
  ON_HOLD: "On Hold",
};

export const STATUS_COLORS: Record<PaymentRequestStatus, string> = {
  PENDING_SUBMISSION: "bg-gray-100 text-gray-700",
  SUBMITTED: "bg-blue-100 text-blue-700",
  SENT_TO_FINANCE: "bg-purple-100 text-purple-700",
  IN_REVIEW: "bg-yellow-100 text-yellow-700",
  PAYMENT_SCHEDULED: "bg-indigo-100 text-indigo-700",
  PAID: "bg-green-100 text-green-700",
  ON_HOLD: "bg-red-100 text-red-700",
};

export const MALAYSIAN_BANKS = [
  "Maybank",
  "CIMB Bank",
  "Public Bank",
  "RHB Bank",
  "Hong Leong Bank",
  "AmBank",
  "Bank Islam",
  "OCBC Bank",
  "HSBC Bank Malaysia",
  "Standard Chartered Bank Malaysia",
  "Alliance Bank Malaysia",
  "Affin Bank",
  "Bank Muamalat Malaysia",
  "Bank Rakyat",
  "Agrobank",
  "BSN (Bank Simpanan Nasional)",
  "MBSB Bank",
  "Citibank Malaysia",
  "UOB Malaysia",
  "CIMB Islamic",
  "Kuwait Finance House Malaysia",
  "Al Rajhi Banking",
  "Other",
];
