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

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendVerificationEmail(
  toEmail: string,
  studentName: string,
  code: string
): Promise<{ sent: boolean; error?: string }> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const verifyLink = `${appUrl}/?verifyCode=${encodeURIComponent(code)}&email=${encodeURIComponent(toEmail)}`;
  const safeName = escapeHtml(studentName);

  try {
    await transporter.sendMail({
      from: smtpFrom,
      to: toEmail,
      subject: `[EMSI Innovation Club] Your Verification Code: ${code}`,
      text: `Welcome to the EMSI Innovation Club Initiation Day, ${studentName}!\n\nYour 6-digit verification code is: ${code}\n\nOr open this link to verify immediately:\n${verifyLink}\n\nGood luck finding the treasure!`,
      html: `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#09090b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;background-color:#ffffff;border:2px solid #09090b;border-radius:20px;overflow:hidden;">
          <tr>
            <td style="background-color:#09090b;color:#ffffff;padding:28px 24px;text-align:center;">
              <div style="display:inline-block;border:1px solid #52525b;border-radius:999px;padding:5px 14px;font-size:10px;font-weight:800;letter-spacing:2px;text-transform:uppercase;color:#e4e4e7;">
                EMSI INNOVATION CLUB
              </div>
              <h1 style="margin:14px 0 4px;font-size:22px;font-weight:900;letter-spacing:-0.4px;color:#ffffff;">
                Initiation Day Treasure Hunt
              </h1>
              <p style="margin:0;font-size:13px;color:#a1a1aa;">
                Identity Verification
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 24px 28px;text-align:center;">
              <p style="margin:0 0 22px;font-size:15px;line-height:1.5;color:#27272a;">
                Welcome aboard, <strong style="color:#09090b;">${safeName}</strong>.<br />
                Enter this 6-digit code in the app to unlock your Hunt Pass:
              </p>
              <div style="background-color:#f4f4f5;border:1.5px solid #09090b;border-radius:14px;padding:22px 16px;margin:0 0 24px;">
                <div style="font-size:10px;font-weight:800;letter-spacing:2px;text-transform:uppercase;color:#71717a;margin-bottom:10px;">
                  6-Digit Verification Code
                </div>
                <div style="font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:36px;font-weight:900;letter-spacing:10px;color:#09090b;line-height:1;">
                  ${code}
                </div>
              </div>
              <a href="${verifyLink}" style="display:inline-block;background-color:#09090b;color:#ffffff;text-decoration:none;font-size:14px;font-weight:800;padding:14px 28px;border-radius:12px;letter-spacing:0.2px;">
                Verify My Account Instantly &rarr;
              </a>
              <p style="margin:22px 0 0;font-size:11px;color:#71717a;line-height:1.5;">
                This code expires in 30 minutes. If you didn&apos;t request this, you can safely ignore this email.
              </p>
            </td>
          </tr>
          <tr>
            <td style="border-top:1px solid #e4e4e7;padding:16px 24px;text-align:center;font-size:11px;color:#71717a;">
              RI Discovery Day &bull; Monochrome Edition
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
      `,
    });
    return { sent: true };
  } catch (err: any) {
    console.warn("[SMTP Warning] Could not reach SMTP server:", err?.message);
    return { sent: false, error: err?.message };
  }
}
