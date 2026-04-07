import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const pathname = req.nextUrl.pathname;

    // Finance/Management routes — require finance or above
    if (pathname.startsWith("/finance")) {
      const allowed = ["FINANCE_USER", "MANAGEMENT_USER", "SUPER_ADMIN"];
      if (!token?.role || !allowed.includes(token.role as string)) {
        return NextResponse.redirect(new URL("/internal", req.url));
      }
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const pathname = req.nextUrl.pathname;
        // Allow public form routes
        if (pathname.startsWith("/form/")) return true;
        // All other routes require authentication
        return !!token;
      },
    },
  }
);

export const config = {
  matcher: [
    "/((?!api/auth|_next/static|_next/image|favicon.ico|form/).*)",
  ],
};
