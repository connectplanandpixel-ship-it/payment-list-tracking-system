import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import VendorFormClient from "./vendor-form-client";

interface PageProps {
  params: { token: string };
}

export default async function VendorFormPage({ params }: PageProps) {
  const { token } = params;

  const request = await prisma.paymentRequest.findUnique({
    where: { formToken: token },
    include: {
      department: true,
      creator: { select: { name: true, email: true } },
    },
  });

  if (!request) return notFound();

  // Check if form has expired
  if (request.formExpiresAt && new Date() > request.formExpiresAt) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="max-w-md w-full text-center p-8">
          <div className="text-6xl mb-4">⏰</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Form Link Expired</h1>
          <p className="text-gray-600">
            This form link has expired. Please contact{" "}
            <strong>{request.creator.name ?? request.creator.email}</strong> to request a new link.
          </p>
        </div>
      </div>
    );
  }

  // Check if already submitted
  if (request.status !== "PENDING_SUBMISSION") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="max-w-md w-full text-center p-8">
          <div className="text-6xl mb-4">✅</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Already Submitted</h1>
          <p className="text-gray-600">
            This form has already been submitted. Thank you!
          </p>
        </div>
      </div>
    );
  }

  return (
    <VendorFormClient
      requestId={request.id}
      token={token}
      description={request.description}
      estimatedAmount={request.estimatedAmount.toString()}
      department={request.department.name}
      creatorName={request.creator.name ?? request.creator.email ?? ""}
    />
  );
}
