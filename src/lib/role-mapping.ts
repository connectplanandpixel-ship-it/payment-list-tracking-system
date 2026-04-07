import { UserRole } from "@/generated/prisma";
import { prisma } from "./prisma";

export interface GroupMembership {
  email: string;
  groups: string[];
}

/**
 * Determine a user's role and department based on their Google Group memberships.
 * Groups are fetched from the Google Admin SDK (Directory API).
 * Falls back to env-based mapping if Admin SDK is unavailable.
 */
export async function resolveRoleFromGroups(
  userEmail: string,
  groups: string[]
): Promise<{ role: UserRole; departmentId: string | null }> {
  const financeGroup = process.env.FINANCE_GROUP_EMAIL!;
  const managementGroup = process.env.MANAGEMENT_GROUP_EMAIL!;

  const deptGroups: Record<string, string> = {};
  if (process.env.DEPT_GROUP_MARKETING)
    deptGroups[process.env.DEPT_GROUP_MARKETING] = "Marketing";
  if (process.env.DEPT_GROUP_PARTNERSHIPS)
    deptGroups[process.env.DEPT_GROUP_PARTNERSHIPS] = "Partnerships";

  // Check management first (highest priority after super admin)
  if (groups.includes(managementGroup)) {
    return { role: UserRole.MANAGEMENT_USER, departmentId: null };
  }

  // Check finance
  if (groups.includes(financeGroup)) {
    return { role: UserRole.FINANCE_USER, departmentId: null };
  }

  // Check department groups
  for (const [groupEmail, deptName] of Object.entries(deptGroups)) {
    if (groups.includes(groupEmail)) {
      // Upsert the department
      const dept = await prisma.department.upsert({
        where: { groupEmail },
        create: { name: deptName, groupEmail },
        update: {},
      });
      return { role: UserRole.DEPARTMENT_USER, departmentId: dept.id };
    }
  }

  // Default: department user without a department
  return { role: UserRole.DEPARTMENT_USER, departmentId: null };
}

/**
 * Fetch Google Groups for a user via the Google Admin Directory API.
 * Requires the service account to have domain-wide delegation with
 * the scope: https://www.googleapis.com/auth/admin.directory.group.readonly
 *
 * Returns empty array if not configured.
 */
export async function fetchUserGoogleGroups(userEmail: string): Promise<string[]> {
  try {
    const keyJson = process.env.GOOGLE_SERVICE_ACCOUNT_KEY;
    if (!keyJson) return [];

    const { google } = await import("googleapis");
    const credentials = JSON.parse(keyJson);

    // Admin email to impersonate (must be a domain admin)
    const adminEmail = process.env.GOOGLE_ADMIN_EMAIL;
    if (!adminEmail) return [];

    const auth = new google.auth.GoogleAuth({
      credentials,
      scopes: ["https://www.googleapis.com/auth/admin.directory.group.readonly"],
      clientOptions: { subject: adminEmail },
    });

    const admin = google.admin({ version: "directory_v1", auth });
    const res = await admin.groups.list({
      userKey: userEmail,
      domain: userEmail.split("@")[1],
    });

    return (res.data.groups || []).map((g) => g.email!).filter(Boolean);
  } catch (err) {
    console.error("Failed to fetch Google Groups:", err);
    return [];
  }
}
