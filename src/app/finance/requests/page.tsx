import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import FinanceRequestsClient from "./finance-requests-client";

export default async function FinanceRequestsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/auth/signin");
  return <FinanceRequestsClient session={session} />;
}
