import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { Role } from "@prisma/client";

const rawJwtSecret = process.env.JWT_SECRET;
if (!rawJwtSecret && process.env.NODE_ENV === "production") {
  throw new Error("CRITICAL: JWT_SECRET environment variable must be set in .env");
}
const JWT_SECRET = new TextEncoder().encode(rawJwtSecret || "dev_only_fallback_secret");

export const SESSION_COOKIE_NAME = "emsi_hunt_session";

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: Role;
  isVerified: boolean;
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(JWT_SECRET);
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function getServerSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export function isValidEmsiEmail(email: string): boolean {
  const rawAllowed = (process.env.ALLOWED_EMAIL_DOMAIN || "*").trim().toLowerCase();
  const normalized = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    return false;
  }
  if (!rawAllowed || rawAllowed === "*" || rawAllowed === "any") {
    return true;
  }
  const domains = rawAllowed
    .split(",")
    .map((d) => d.trim())
    .filter(Boolean);
  return domains.some(
    (d) => normalized.endsWith(`@${d}`) && normalized.length > d.length + 1
  );
}
