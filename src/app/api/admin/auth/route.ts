import { NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const username = String(body.username || "").trim();
    const password = String(body.password || "");

    const rate = checkRateLimit(`admin_login:${username || "anon"}`, 5, 15 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Too many admin login attempts. Locked for ${rate.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const envUser = (process.env.ADMIN_USERNAME || "").trim();
    const envPass = process.env.ADMIN_PASSWORD || "";

    if (!envUser || !envPass) {
      return NextResponse.json(
        { error: "ADMIN_USERNAME and ADMIN_PASSWORD must be configured in .env" },
        { status: 500 }
      );
    }

    const userMatch = safeCompare(username, envUser);
    const passMatch = safeCompare(password, envPass);

    if (!userMatch || !passMatch) {
      return NextResponse.json(
        { error: "Invalid Admin credentials." },
        { status: 401 }
      );
    }

    const allowedDomain = process.env.ALLOWED_EMAIL_DOMAIN || "emsi-edu.ma";
    const adminEmail = envUser.includes("@")
      ? envUser.toLowerCase()
      : `${envUser.toLowerCase()}@${allowedDomain}`;

    const passwordHash = await bcrypt.hash(envPass, 10);

    const adminRecord = await prisma.user.upsert({
      where: { email: adminEmail },
      update: {
        role: "GAME_MASTER",
        isVerified: true,
        passwordHash,
      },
      create: {
        email: adminEmail,
        name: "Game Master (Admin)",
        passwordHash,
        isVerified: true,
        role: "GAME_MASTER",
      },
    });

    const token = await createSessionToken({
      userId: adminRecord.id,
      email: adminRecord.email,
      name: adminRecord.name,
      role: "GAME_MASTER",
      isVerified: true,
    });

    const res = NextResponse.json({
      ok: true,
      user: {
        id: adminRecord.id,
        email: adminRecord.email,
        name: adminRecord.name,
        role: adminRecord.role,
        isVerified: true,
      },
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
    });

    return res;
  } catch (err) {
    console.error("[Admin Auth Error]", err);
    return NextResponse.json(
      { error: "Admin authentication failed." },
      { status: 500 }
    );
  }
}
