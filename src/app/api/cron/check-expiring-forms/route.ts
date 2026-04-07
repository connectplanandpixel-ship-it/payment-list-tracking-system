import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { notifyFormLinkExpiringSoon } from "@/lib/email";
import { buildFormUrl } from "@/lib/form-token";

// This endpoint should be called daily by a cron job (e.g. Vercel Cron or external scheduler)
// Secure it with a shared secret in production
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  // Find requests whose form expires within the next 24 hours and are still PENDING_SUBMISSION
  const expiringRequests = await prisma.paymentRequest.findMany({
    where: {
      status: "PENDING_SUBMISSION",
      formExpiresAt: {
        gte: now,
        lte: in24h,
      },
      formToken: { not: null },
    },
    include: {
      creator: { select: { name: true, email: true } },
    },
  });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  let notified = 0;

  for (const request of expiringRequests) {
    if (request.creator.email && request.formToken && request.formExpiresAt) {
      const formUrl = buildFormUrl(request.formToken);
      await notifyFormLinkExpiringSoon(
        request.creator.email,
        request.creator.name ?? "",
        request.description,
        formUrl,
        request.formExpiresAt.toLocaleDateString("en-MY")
      ).catch(console.error);
      notified++;
    }
  }

  return NextResponse.json({ success: true, notified });
}
