import { PrismaClient } from "@/generated/prisma";

// Prisma 7 requires the database URL to be passed via the datasource adapter
// or via environment variables picked up through prisma.config.ts.
// In Next.js we use the standard DATABASE_URL env variable.

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  } as any); // eslint-disable-line @typescript-eslint/no-explicit-any

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
