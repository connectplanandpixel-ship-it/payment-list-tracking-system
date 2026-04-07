import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

const FROM_EMAIL = "Payment Tracker <noreply@paymenttracker.app>";

export interface EmailPayload {
  to: string | string[];
  subject: string;
  html: string;
}

export async function sendEmail(payload: EmailPayload) {
  try {
    const { data, error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: Array.isArray(payload.to) ? payload.to : [payload.to],
      subject: payload.subject,
      html: payload.html,
    });

    if (error) {
      console.error("Email send error:", error);
      return { success: false, error };
    }

    return { success: true, data };
  } catch (err) {
    console.error("Email send exception:", err);
    return { success: false, error: err };
  }
}

// ─── Email Templates ─────────────────────────────────────────────────────────

export async function sendVendorSubmissionConfirmation(
  vendorEmail: string,
  vendorName: string,
  requestDescription: string
) {
  return sendEmail({
    to: vendorEmail,
    subject: "Invoice Submission Confirmed",
    html: `
      <h2>Thank you, ${vendorName}!</h2>
      <p>Your invoice submission for <strong>${requestDescription}</strong> has been received.</p>
      <p>Our team will review it and be in touch shortly.</p>
      <p>Thank you for your patience.</p>
    `,
  });
}

export async function notifyDeptUserOnSubmission(
  deptUserEmail: string,
  deptUserName: string,
  payeeName: string,
  requestId: string,
  appUrl: string
) {
  return sendEmail({
    to: deptUserEmail,
    subject: `Invoice Submitted — ${payeeName}`,
    html: `
      <h2>Invoice Submitted</h2>
      <p>Hi ${deptUserName},</p>
      <p><strong>${payeeName}</strong> has submitted their invoice for your payment request.</p>
      <p><a href="${appUrl}/internal/requests/${requestId}">View Request</a></p>
    `,
  });
}

export async function notifyFinanceUrgentFlag(
  financeEmail: string,
  payeeName: string,
  department: string,
  urgentDeadline: string,
  requestId: string,
  appUrl: string
) {
  return sendEmail({
    to: financeEmail,
    subject: `URGENT Payment Request — ${payeeName} (${department})`,
    html: `
      <h2>Urgent Payment Request Flagged</h2>
      <p>A payment request has been marked as <strong>URGENT</strong>.</p>
      <ul>
        <li><strong>Payee:</strong> ${payeeName}</li>
        <li><strong>Department:</strong> ${department}</li>
        <li><strong>Urgent Deadline:</strong> ${urgentDeadline}</li>
      </ul>
      <p><a href="${appUrl}/finance/requests/${requestId}">Review Request</a></p>
    `,
  });
}

export async function notifyFinanceSentToReview(
  financeEmail: string,
  payeeName: string,
  department: string,
  requestId: string,
  appUrl: string
) {
  return sendEmail({
    to: financeEmail,
    subject: `New Payment Request for Review — ${payeeName}`,
    html: `
      <h2>Payment Request Sent to Finance</h2>
      <p>A new payment request has been submitted for your review.</p>
      <ul>
        <li><strong>Payee:</strong> ${payeeName}</li>
        <li><strong>Department:</strong> ${department}</li>
      </ul>
      <p><a href="${appUrl}/finance/workflow/pending">Review in Finance Dashboard</a></p>
    `,
  });
}

export async function notifyManagementPaymentTable(
  managementEmail: string,
  tableHtml: string,
  count: number,
  appUrl: string
) {
  return sendEmail({
    to: managementEmail,
    subject: `Payment Approval Required — ${count} Requests`,
    html: `
      <h2>Payment Requests Pending Management Approval</h2>
      <p>${count} payment request(s) require your approval and scheduling.</p>
      ${tableHtml}
      <p><a href="${appUrl}/finance/workflow/approved">Review & Schedule in Dashboard</a></p>
    `,
  });
}

export async function notifyFinanceManagementApproved(
  financeEmail: string,
  count: number,
  appUrl: string
) {
  return sendEmail({
    to: financeEmail,
    subject: `Management Approved ${count} Payment(s) for Scheduling`,
    html: `
      <h2>Payments Approved & Scheduled by Management</h2>
      <p>${count} payment request(s) have been approved and scheduled by Management.</p>
      <p><a href="${appUrl}/finance/workflow/approved">View Approved Payments</a></p>
    `,
  });
}

export async function notifyDeptUserPaid(
  deptUserEmail: string,
  deptUserName: string,
  payeeName: string,
  amount: string,
  paymentRef: string,
  requestId: string,
  appUrl: string
) {
  return sendEmail({
    to: deptUserEmail,
    subject: `Payment Processed — ${payeeName}`,
    html: `
      <h2>Payment Completed</h2>
      <p>Hi ${deptUserName},</p>
      <p>The payment for <strong>${payeeName}</strong> has been processed.</p>
      <ul>
        <li><strong>Amount:</strong> MYR ${amount}</li>
        <li><strong>Reference:</strong> ${paymentRef}</li>
      </ul>
      <p><a href="${appUrl}/internal/requests/${requestId}">View Request</a></p>
    `,
  });
}

export async function notifyDeptUserOnHold(
  deptUserEmail: string,
  deptUserName: string,
  payeeName: string,
  reason: string,
  requestId: string,
  appUrl: string
) {
  return sendEmail({
    to: deptUserEmail,
    subject: `Payment Request On Hold — ${payeeName}`,
    html: `
      <h2>Payment Request Put On Hold</h2>
      <p>Hi ${deptUserName},</p>
      <p>Your payment request for <strong>${payeeName}</strong> has been placed on hold.</p>
      <p><strong>Reason:</strong> ${reason}</p>
      <p><a href="${appUrl}/internal/requests/${requestId}">View Request</a></p>
    `,
  });
}

export async function notifyFormLinkExpiringSoon(
  deptUserEmail: string,
  deptUserName: string,
  payeeName: string,
  formUrl: string,
  expiresAt: string
) {
  return sendEmail({
    to: deptUserEmail,
    subject: `Form Link Expiring Soon — ${payeeName}`,
    html: `
      <h2>Vendor Form Link Expiring Soon</h2>
      <p>Hi ${deptUserName},</p>
      <p>The form link sent to <strong>${payeeName}</strong> will expire on <strong>${expiresAt}</strong>.</p>
      <p>If the vendor has not yet submitted, please resend them the link:</p>
      <p><a href="${formUrl}">${formUrl}</a></p>
    `,
  });
}
