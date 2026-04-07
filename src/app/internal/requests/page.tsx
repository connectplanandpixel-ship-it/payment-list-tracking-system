import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import RequestsClient from "./requests-client";

export default async function RequestsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/auth/signin");
  return <RequestsClient session={session} />;
}
