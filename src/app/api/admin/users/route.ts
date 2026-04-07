import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-helpers";
import { UserRole } from "@/generated/prisma";
import { z } from "zod";

export async function GET() {
  const { session, error } = await requireRole([UserRole.SUPER_ADMIN]);
  if (error) return error;

  const users = await prisma.user.findMany({
    include: { department: true },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ users });
}

const updateUserSchema = z.object({
  userId: z.string(),
  role: z.nativeEnum(UserRole),
  departmentId: z.string().nullable().optional(),
});

export async function PATCH(req: NextRequest) {
  const { session, error } = await requireRole([UserRole.SUPER_ADMIN]);
  if (error) return error;

  const body = await req.json();
  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues }, { status: 400 });
  }

  const { userId, role, departmentId } = parsed.data;

  const user = await prisma.user.update({
    where: { id: userId },
    data: { role, departmentId },
    include: { department: true },
  });

  return NextResponse.json({ user });
}
