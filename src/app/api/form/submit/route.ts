import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { encryptIfPresent } from "@/lib/encryption";
import { uploadInvoice } from "@/lib/google-drive";
import {
  sendVendorSubmissionConfirmation,
  notifyDeptUserOnSubmission,
} from "@/lib/email";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const token = formData.get("token") as string;
    const dataStr = formData.get("data") as string;
    const file = formData.get("file") as File | null;

    if (!token || !dataStr) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Find the payment request
    const request = await prisma.paymentRequest.findUnique({
      where: { formToken: token },
      include: {
        department: true,
        creator: { select: { name: true, email: true, id: true } },
      },
    });

    if (!request) {
      return NextResponse.json({ error: "Invalid form token" }, { status: 404 });
    }

    if (request.formExpiresAt && new Date() > request.formExpiresAt) {
      return NextResponse.json({ error: "Form link has expired" }, { status: 410 });
    }

    if (request.status !== "PENDING_SUBMISSION") {
      return NextResponse.json({ error: "Form already submitted" }, { status: 409 });
    }

    const data = JSON.parse(dataStr);

    // Validate file
    if (!file) {
      return NextResponse.json({ error: "Invoice file is required" }, { status: 400 });
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: "File size exceeds 10MB limit" }, { status: 400 });
    }

    const allowedTypes = ["application/pdf", "image/jpeg", "image/png"];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Only PDF, JPG, and PNG files are allowed" },
        { status: 400 }
      );
    }

    // Upload invoice to Google Drive
    const fileBuffer = Buffer.from(await file.arrayBuffer());
    const payeeName =
      data.entityType === "INDIVIDUAL" ? data.fullName : data.companyName;

    let uploadResult = null;
    try {
      uploadResult = await uploadInvoice(
        fileBuffer,
        file.name,
        file.type,
        request.id,
        payeeName,
        request.department.name
      );
    } catch (err) {
      console.error("Google Drive upload failed:", err);
      // Continue without Drive upload — store placeholder
    }

    // Create or update Payee with encrypted sensitive fields
    const payee = await prisma.payee.create({
      data: {
        entityType: data.entityType,
        fullName: data.entityType === "INDIVIDUAL" ? data.fullName : null,
        companyName: data.entityType === "BUSINESS" ? data.companyName : null,
        icNumber: encryptIfPresent(data.icNumber),
        brn: data.brn ?? null,
        tinNumber: encryptIfPresent(data.tinNumber),
        sstNumber: data.sstNumber ?? null,
        bankName: data.bankName,
        bankAccountNumber: encryptIfPresent(data.bankAccountNumber) ?? "",
        accountHolderName: data.accountHolderName,
        contactEmail: data.contactEmail ?? null,
        contactPhone: data.contactPhone ?? null,
      },
    });

    // Update PaymentRequest
    await prisma.paymentRequest.update({
      where: { id: request.id },
      data: {
        payeeId: payee.id,
        status: "SUBMITTED",
      },
    });

    // Store Invoice record
    if (uploadResult) {
      await prisma.invoice.create({
        data: {
          paymentRequestId: request.id,
          fileName: uploadResult.fileName,
          googleDriveFileId: uploadResult.fileId,
          googleDriveUrl: uploadResult.fileUrl,
        },
      });
    }

    // Audit log
    await prisma.auditLog.create({
      data: {
        entityType: "PaymentRequest",
        entityId: request.id,
        action: "VENDOR_SUBMITTED",
        performedBy: request.creator.id,
        paymentRequestId: request.id,
        metadata: { payeeName, entityType: data.entityType },
      },
    });

    // Send emails
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

    if (data.contactEmail) {
      await sendVendorSubmissionConfirmation(
        data.contactEmail,
        payeeName,
        request.description
      ).catch(console.error);
    }

    if (request.creator.email) {
      await notifyDeptUserOnSubmission(
        request.creator.email,
        request.creator.name ?? "",
        payeeName,
        request.id,
        appUrl
      ).catch(console.error);
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Form submission error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
