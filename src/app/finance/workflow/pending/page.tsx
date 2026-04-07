import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import PendingWorkflowClient from "./pending-client";

export default async function PendingWorkflowPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/auth/signin");
  return <PendingWorkflowClient session={session} />;
}
