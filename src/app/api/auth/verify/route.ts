import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createSessionToken,
  getServerSession,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendVerificationEmail } from "@/lib/mailer";

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    const body = await req.json();

    // Resend verification email action
    if (body.action === "resend") {
      if (!session) {
        return NextResponse.json({ error: "Not signed in." }, { status: 401 });
      }
      const rate = checkRateLimit(`resend:${session.userId}`, 3, 2 * 60 * 1000);
      if (!rate.allowed) {
        return NextResponse.json(
          { error: `Please wait ${rate.retryAfterSeconds}s before resending.` },
          { status: 429 }
        );
      }

      const verifyCode = Math.floor(100000 + Math.random() * 900000).toString();
      const user = await prisma.user.update({
        where: { id: session.userId },
        data: {
          verifyCode,
          verifyExpiresAt: new Date(Date.now() + 30 * 60 * 1000),
        },
      });

      await sendVerificationEmail(user.email, user.name, verifyCode);
      return NextResponse.json({ ok: true, message: "Verification email sent." });
    }

    // Verify 6-digit code
    const code = (body.code || "").trim();
    const emailParam = (body.email || session?.email || "").trim().toLowerCase();

    if (!emailParam || !code) {
      return NextResponse.json(
        { error: "Verification code is required." },
        { status: 400 }
      );
    }

    const rate = checkRateLimit(`verify:${emailParam}`, 8, 5 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Too many attempts. Wait ${rate.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const user = await prisma.user.findUnique({ where: { email: emailParam } });
    if (!user) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    if (user.isVerified) {
      return NextResponse.json({ ok: true, alreadyVerified: true });
    }

    if (!user.verifyCode || user.verifyCode !== code) {
      return NextResponse.json(
        { error: "Invalid 6-digit verification code." },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        isVerified: true,
        verifyCode: null,
      },
    });

    const token = await createSessionToken({
      userId: updated.id,
      email: updated.email,
      name: updated.name,
      role: updated.role,
      isVerified: true,
    });

    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
    });

    return res;
  } catch (err) {
    console.error("[Verify Error]", err);
    return NextResponse.json(
      { error: "Verification failed." },
      { status: 500 }
    );
  }
}
