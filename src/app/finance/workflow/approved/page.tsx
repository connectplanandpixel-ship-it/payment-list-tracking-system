import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import ApprovedWorkflowClient from "./approved-client";

export default async function ApprovedWorkflowPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/auth/signin");
  return <ApprovedWorkflowClient session={session} />;
}
