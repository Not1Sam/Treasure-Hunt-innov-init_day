import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifySessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";

const ALLOWED_API_ROUTES: Record<string, string[]> = {
  "/api/auth/register": ["POST"],
  "/api/auth/login": ["POST"],
  "/api/auth/verify": ["POST"],
  "/api/auth/logout": ["POST"],
  "/api/admin/auth": ["POST"],
  "/api/me/state": ["GET"],
  "/api/leaderboard": ["GET"],
  "/api/team/vote": ["POST"],
  "/api/team/name": ["POST"],
  "/api/team/assign-quest": ["POST"],
  "/api/team/challenge": ["POST"],
  "/api/team/scan-cypher": ["POST"],
  "/api/team/scan-treasure-step": ["POST"],
  "/api/team/scan-campus-qr": ["POST"],
  "/api/team/ransomware": ["POST"],
  "/api/staff/scan": ["POST"],
  "/api/admin/dashboard": ["GET", "POST"],
};

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const method = req.method.toUpperCase();

  // 1. Block common probing/exploit paths immediately
  if (
    pathname.includes("..") ||
    pathname.startsWith("/.env") ||
    pathname.startsWith("/.git") ||
    pathname.startsWith("/wp-") ||
    pathname.startsWith("/phpmyadmin") ||
    pathname.startsWith("/prisma")
  ) {
    if (pathname.startsWith("/api")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.redirect(new URL("/", req.url));
  }

  // 1b. Subdomain isolation for production domains (hunt / skidblatnir / god)
  const host = (req.headers.get("host") || "").split(":")[0].toLowerCase();
  const isPageRoute =
    !pathname.startsWith("/api") &&
    !pathname.startsWith("/_next") &&
    !pathname.includes(".");
  if (isPageRoute) {
    if (host === "hunt.bungus.fyi") {
      if (pathname.startsWith("/staff") || pathname.startsWith("/admin")) {
        return NextResponse.redirect(new URL("/", req.url));
      }
    } else if (host === "skidblatnir.bungus.fyi") {
      if (pathname === "/" || pathname.startsWith("/admin")) {
        return NextResponse.redirect(new URL("/staff", req.url));
      }
    } else if (host === "god.bungus.fyi") {
      if (pathname === "/" || pathname.startsWith("/staff")) {
        return NextResponse.redirect(new URL("/admin", req.url));
      }
    }
  }

  // 2. Strict API Firewall: Reject any unlisted /api/* route or disallowed HTTP method
  if (pathname.startsWith("/api")) {
    const allowedMethods = ALLOWED_API_ROUTES[pathname];
    if (!allowedMethods || !allowedMethods.includes(method)) {
      return NextResponse.json(
        {
          error: `Blocked: ${method} ${pathname} is not permitted.`,
        },
        { status: 403 }
      );
    }

    // Enforce Staff / Game Master session on /api/staff/* and /api/admin/dashboard
    if (
      pathname.startsWith("/api/staff") ||
      pathname === "/api/admin/dashboard"
    ) {
      const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
      const session = token ? await verifySessionToken(token) : null;
      if (
        !session ||
        (session.role !== "STAFF" && session.role !== "GAME_MASTER")
      ) {
        return NextResponse.json(
          { error: "Unauthorized: Staff or Game Master credentials required." },
          { status: 403 }
        );
      }
    }

    return NextResponse.next();
  }

  // 3. Protect /staff route (requires STAFF or GAME_MASTER session, else redirect to / — except on staff subdomain where /staff renders its own gate)
  if (pathname.startsWith("/staff") && host !== "skidblatnir.bungus.fyi") {
    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    const session = token ? await verifySessionToken(token) : null;
    if (
      !session ||
      (session.role !== "STAFF" && session.role !== "GAME_MASTER")
    ) {
      return NextResponse.redirect(new URL("/", req.url));
    }
  }

  // Note: /admin renders its own built-in .env Admin Login Gate if user is not yet signed in as GAME_MASTER,
  // while blocking regular logged-in PARTICIPANT accounts from viewing dashboard data.

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.json|icon.svg|icon-192.png|icon-512.png|apple-touch-icon.png|sw.js).*)",
  ],
};
