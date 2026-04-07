import { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "./prisma";
import { fetchUserGoogleGroups, resolveRoleFromGroups } from "./role-mapping";
import { UserRole } from "@/generated/prisma";
import type { Adapter } from "next-auth/adapters";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      role: UserRole;
      departmentId: string | null;
    };
  }

  interface User {
    role: UserRole;
    departmentId: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role: UserRole;
    departmentId: string | null;
    userId: string;
  }
}

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma) as Adapter,
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: {
        params: {
          scope: "openid email profile",
          prompt: "select_account",
        },
      },
    }),
  ],
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async signIn({ user, account }) {
      if (!user.email) return false;

      // Fetch user's Google Group memberships
      const groups = await fetchUserGoogleGroups(user.email);
      const { role, departmentId } = await resolveRoleFromGroups(user.email, groups);

      // Update or create user with resolved role
      await prisma.user.upsert({
        where: { email: user.email },
        create: {
          email: user.email,
          name: user.name,
          image: user.image,
          role,
          departmentId,
        },
        update: {
          role,
          departmentId,
          name: user.name,
          image: user.image,
        },
      });

      return true;
    },

    async jwt({ token, user }) {
      if (user) {
        token.userId = user.id;
        token.role = (user as any).role ?? UserRole.DEPARTMENT_USER;
        token.departmentId = (user as any).departmentId ?? null;
      }

      // Refresh role from DB on each token refresh
      if (token.userId && !user) {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.userId },
          select: { role: true, departmentId: true },
        });
        if (dbUser) {
          token.role = dbUser.role;
          token.departmentId = dbUser.departmentId;
        }
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.userId;
        session.user.role = token.role;
        session.user.departmentId = token.departmentId;
      }
      return session;
    },
  },
  pages: {
    signIn: "/auth/signin",
    error: "/auth/error",
  },
};
