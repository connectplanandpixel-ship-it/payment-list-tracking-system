"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { NavUser } from "@/components/shared/nav-user";
import { UserRole } from "@/generated/prisma";
import {
  LayoutDashboard,
  FileText,
  GitBranch,
  BarChart3,
  Settings,
} from "lucide-react";

const navItems = [
  { href: "/finance", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/finance/requests", label: "Payments", icon: FileText },
  { href: "/finance/workflow/pending", label: "Workflow", icon: GitBranch },
  { href: "/finance/reports", label: "Reports", icon: BarChart3 },
  { href: "/finance/settings", label: "Settings", icon: Settings },
];

interface Props {
  user: { name?: string | null; email?: string | null; image?: string | null };
  role: UserRole;
}

export default function FinanceNav({ user, role }: Props) {
  const pathname = usePathname();

  const roleLabel =
    role === UserRole.MANAGEMENT_USER
      ? "Management"
      : role === UserRole.SUPER_ADMIN
      ? "Super Admin"
      : "Finance";

  return (
    <header className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-8">
            <Link href="/finance" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-indigo-600 rounded-md flex items-center justify-center">
                <span className="text-white font-bold text-sm">PT</span>
              </div>
              <div>
                <span className="font-semibold text-gray-900">Payment Tracker</span>
                <span className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-indigo-100 text-indigo-700">
                  {roleLabel}
                </span>
              </div>
            </Link>
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map(({ href, label, icon: Icon, exact }) => {
                const isActive = exact ? pathname === href : pathname.startsWith(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    className={cn(
                      "flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                      isActive
                        ? "bg-indigo-50 text-indigo-700"
                        : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                    )}
                  >
                    <Icon className="w-4 h-4" />
                    {label}
                  </Link>
                );
              })}
            </nav>
          </div>
          <NavUser />
        </div>
      </div>
    </header>
  );
}
