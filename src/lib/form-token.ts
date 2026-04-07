import crypto from "crypto";

/**
 * Generate a secure random token for vendor form links.
 */
export function generateFormToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

/**
 * Calculate form expiry date based on FORM_LINK_EXPIRY_DAYS env var.
 */
export function calculateFormExpiry(): Date {
  const days = parseInt(process.env.FORM_LINK_EXPIRY_DAYS || "7", 10);
  const expiry = new Date();
  expiry.setDate(expiry.getDate() + days);
  return expiry;
}

/**
 * Build the full shareable form URL.
 */
export function buildFormUrl(token: string): string {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return `${appUrl}/form/${token}`;
}
