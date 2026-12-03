import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  createSessionToken,
  isValidEmsiEmail,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendVerificationEmail } from "@/lib/mailer";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = (body.email || "").trim().toLowerCase();
    const name = (body.name || "").trim();
    const password = body.password || "";

    if (!name || name.length < 2) {
      return NextResponse.json(
        { error: "Please enter your full name." },
        { status: 400 }
      );
    }

    if (!isValidEmsiEmail(email)) {
      const domain = (process.env.ALLOWED_EMAIL_DOMAIN || "*").trim();
      const msg =
        !domain || domain === "*" || domain === "any"
          ? "Please enter a valid email address (e.g. your Gmail)."
          : `Please use an allowed email ending with @${domain}`;
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    if (!password || password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const rate = checkRateLimit(`register:${email}`, 5, 10 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Too many attempts. Try again in ${rate.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this EMSI email already exists. Please sign in." },
        { status: 409 }
      );
    }

    const config = await prisma.gameConfig.findUnique({
      where: { id: "singleton" },
    });
    const autoVerify = Boolean(config?.autoVerifyUsers);

    const passwordHash = await bcrypt.hash(password, 10);
    const verifyCode = Math.floor(100000 + Math.random() * 900000).toString();
    const verifyExpiresAt = new Date(Date.now() + 30 * 60 * 1000);

    const user = await prisma.user.create({
      data: {
        email,
        name,
        passwordHash,
        isVerified: autoVerify,
        verifyCode: autoVerify ? null : verifyCode,
        verifyExpiresAt: autoVerify ? null : verifyExpiresAt,
      },
    });

    if (!autoVerify) {
      await sendVerificationEmail(user.email, user.name, verifyCode);
    }

    const token = await createSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      isVerified: user.isVerified,
    });

    const res = NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        isVerified: user.isVerified,
      },
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
    });

    return res;
  } catch (err: any) {
    console.error("[Register Error]", err);
    return NextResponse.json(
      { error: "Registration failed. Please try again." },
      { status: 500 }
    );
  }
}
