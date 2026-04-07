import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { UserRole } from "@/generated/prisma";

export default async function RootPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/auth/signin");
  }

  const role = session.user.role;

  if (
    role === UserRole.FINANCE_USER ||
    role === UserRole.MANAGEMENT_USER ||
    role === UserRole.SUPER_ADMIN
  ) {
    redirect("/finance");
  }

  redirect("/internal");
}
