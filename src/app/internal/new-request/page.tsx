import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import NewRequestClient from "./new-request-client";

export default async function NewRequestPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/auth/signin");

  if (!session.user.departmentId) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">
          Your account is not assigned to a department. Please contact your administrator.
        </p>
      </div>
    );
  }

  return <NewRequestClient />;
}
