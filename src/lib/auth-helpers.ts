import { getServerSession } from "next-auth";
import { authOptions } from "./auth";
import { NextResponse } from "next/server";

type UserRole = "DEPARTMENT_USER" | "FINANCE_USER" | "MANAGEMENT_USER" | "SUPER_ADMIN";

export async function getSession() {
  return getServerSession(authOptions);
}

export async function requireAuth() {
  const session = await getSession();
  if (!session?.user) {
    return { session: null, error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  return { session, error: null };
}

export async function requireRole(roles: UserRole[]) {
  const { session, error } = await requireAuth();
  if (error) return { session: null, error };
  if (!roles.includes(session!.user.role as UserRole)) {
    return {
      session: null,
      error: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
  return { session: session!, error: null };
}

export function isFinanceOrAbove(role: string): boolean {
  return ["FINANCE_USER", "MANAGEMENT_USER", "SUPER_ADMIN"].includes(role);
}

export function isManagementOrAbove(role: string): boolean {
  return ["MANAGEMENT_USER", "SUPER_ADMIN"].includes(role);
}

export function isSuperAdmin(role: string): boolean {
  return role === "SUPER_ADMIN";
}
