"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { NavUser } from "@/components/shared/nav-user";
import { LayoutDashboard, FileText, Plus, FileImage } from "lucide-react";

const navItems = [
  { href: "/internal", label: "Dashboard", icon: LayoutDashboard },
  { href: "/internal/requests", label: "Payment Requests", icon: FileText },
  { href: "/internal/new-request", label: "New Request", icon: Plus },
  { href: "/internal/invoices", label: "Invoices", icon: FileImage },
];

interface Props {
  user: { name?: string | null; email?: string | null; image?: string | null };
}

export default function InternalNav({ user }: Props) {
  const pathname = usePathname();

  return (
    <header className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-8">
            <Link href="/internal" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-sm">PT</span>
              </div>
              <span className="font-semibold text-gray-900">Payment Tracker</span>
            </Link>
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                    pathname === href
                      ? "bg-primary/10 text-primary"
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </Link>
              ))}
            </nav>
          </div>
          <NavUser />
        </div>
      </div>
    </header>
  );
}
