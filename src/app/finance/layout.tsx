import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { UserRole } from "@/generated/prisma";
import FinanceNav from "./finance-nav";

export default async function FinanceLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/auth/signin");

  const allowed = ["FINANCE_USER", "MANAGEMENT_USER", "SUPER_ADMIN"];
  if (!allowed.includes(session.user.role)) {
    redirect("/internal");
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <FinanceNav user={session.user} role={session.user.role} />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">{children}</main>
    </div>
  );
}
