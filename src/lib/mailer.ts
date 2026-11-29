import nodemailer from "nodemailer";

const smtpHost = process.env.SMTP_HOST || "localhost";
const smtpPort = parseInt(process.env.SMTP_PORT || "1025", 10);
const smtpSecure = process.env.SMTP_SECURE === "true";
const smtpUser = process.env.SMTP_USER || "";
const smtpPass = process.env.SMTP_PASS || "";
const smtpFrom =
  process.env.SMTP_FROM || "EMSI Innovation Club <no-reply@emsi-innov.ma>";

export const transporter = nodemailer.createTransport({
  host: smtpHost,
  port: smtpPort,
  secure: smtpSecure,
  auth: smtpUser ? { user: smtpUser, pass: smtpPass } : undefined,
  tls: {
    rejectUnauthorized: false,
  },
});

export async function sendVerificationEmail(
  toEmail: string,
  studentName: string,
  code: string
): Promise<{ sent: boolean; error?: string }> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const verifyLink = `${appUrl}/?verifyCode=${encodeURIComponent(code)}&email=${encodeURIComponent(toEmail)}`;

  try {
    await transporter.sendMail({
      from: smtpFrom,
      to: toEmail,
      subject: `[EMSI Innovation Club] Your Treasure Hunt Verification Code: ${code}`,
      text: `Welcome to the EMSI Innovation Club Initiation Day, ${studentName}!\n\nYour 6-digit verification code is: ${code}\n\nOr tap this link to verify immediately:\n${verifyLink}\n\nGood luck finding the treasure!`,
      html: `
        <div style="font-family: system-ui, -apple-system, sans-serif; max-width: 480px; margin: 0 auto; background: #070B14; color: #F8FAFC; padding: 32px 24px; border-radius: 16px; border: 1px solid #1E293B;">
          <div style="text-align: center; margin-bottom: 24px;">
            <span style="background: #00A651; color: #fff; font-weight: 700; padding: 6px 14px; border-radius: 999px; font-size: 12px; letter-spacing: 1px;">EMSI INNOVATION CLUB</span>
            <h1 style="margin: 16px 0 8px; font-size: 22px; color: #FFFFFF;">Initiation Day Treasure Hunt</h1>
            <p style="margin: 0; color: #94A3B8; font-size: 14px;">Welcome aboard, <strong>${studentName}</strong>!</p>
          </div>
          <div style="background: #0F172A; border: 1px solid #334155; border-radius: 12px; padding: 24px; text-align: center; margin-bottom: 24px;">
            <p style="margin: 0 0 12px; font-size: 13px; color: #94A3B8; text-transform: uppercase; letter-spacing: 1px;">Your 6-Digit Verification Code</p>
            <div style="font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #10B981; font-family: monospace;">${code}</div>
          </div>
          <div style="text-align: center;">
            <a href="${verifyLink}" style="display: inline-block; background: #00A651; color: #FFFFFF; text-decoration: none; font-weight: 700; padding: 14px 28px; border-radius: 12px; font-size: 15px;">Verify My Account Instantly</a>
          </div>
        </div>
      `,
    });
    return { sent: true };
  } catch (err: any) {
    console.warn("[SMTP Warning] Could not reach SMTP server:", err?.message);
    return { sent: false, error: err?.message };
  }
}
