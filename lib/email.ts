import nodemailer from "nodemailer";
import type { OtpPurpose } from "@/types/auth";

if (typeof window !== "undefined") {
  throw new Error("lib/email.ts must only be used on the server.");
}

function getBrevoConfig(): { apiKey: string; senderEmail: string; senderName: string } | null {
  const apiKey = process.env.BREVO_API_KEY?.trim() || "";
  const senderEmail =
    process.env.BREVO_SENDER_EMAIL?.trim() || process.env.GMAIL_USER?.trim() || "";
  const senderName = process.env.BREVO_SENDER_NAME?.trim() || "Khao Hatke";

  if (!apiKey || !senderEmail || apiKey.startsWith("replace-with-")) {
    return null;
  }

  return { apiKey, senderEmail, senderName };
}

function getGmailCredentials(): { user: string; pass: string } | null {
  const user = process.env.GMAIL_USER?.trim() || "";
  const pass = (process.env.GMAIL_APP_PASSWORD?.trim() || "").replace(/\s+/g, "");

  if (
    !user ||
    !pass ||
    user === "your-email@gmail.com" ||
    pass.includes("xxxx")
  ) {
    return null;
  }

  return { user, pass };
}

export function isEmailConfigured(): boolean {
  return Boolean(getBrevoConfig() || getGmailCredentials());
}

async function sendViaBrevo(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<void> {
  const config = getBrevoConfig();
  if (!config) {
    throw new Error("Brevo is not configured.");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "api-key": config.apiKey,
      },
      signal: controller.signal,
      body: JSON.stringify({
        sender: {
          name: config.senderName,
          email: config.senderEmail,
        },
        to: [{ email: params.to }],
        subject: params.subject,
        htmlContent: params.html,
        textContent: params.text,
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      throw new Error(`Brevo API error (${res.status}): ${errBody.slice(0, 200)}`);
    }
  } finally {
    clearTimeout(timeout);
  }
}

async function sendViaGmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<void> {
  const creds = getGmailCredentials();
  if (!creds) {
    throw new Error(
      "Email service is not configured. Set BREVO_API_KEY + BREVO_SENDER_EMAIL (or GMAIL_USER + GMAIL_APP_PASSWORD)."
    );
  }

  const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    auth: {
      user: creds.user,
      pass: creds.pass,
    },
  });

  await transporter.sendMail({
    from: `"Khao Hatke" <${creds.user}>`,
    to: params.to,
    subject: params.subject,
    text: params.text,
    html: params.html,
  });
}

async function sendEmailMessage(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<void> {
  if (getBrevoConfig()) {
    await sendViaBrevo(params);
    return;
  }
  await sendViaGmail(params);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildOtpEmailTemplate(params: {
  name: string;
  otp: string;
  purpose: OtpPurpose;
}): { subject: string; html: string; text: string } {
  const safeName = escapeHtml(params.name || "Foodie");

  const subject =
    params.purpose === "signup"
      ? `${params.otp} is your Khao Hatke verification code`
      : params.purpose === "login"
        ? `${params.otp} is your Khao Hatke sign-in code`
        : `${params.otp} is your Khao Hatke password reset code`;

  const headline =
    params.purpose === "signup"
      ? "Verify your email address"
      : params.purpose === "login"
        ? "Confirm your sign-in"
        : "Reset your password";

  const intro =
    params.purpose === "signup"
      ? "Welcome to Khao Hatke! Enter this 6-digit verification code to activate your account and start discovering great food & deals."
      : params.purpose === "login"
        ? "Enter this 6-digit verification code to complete signing in to your Khao Hatke account."
        : "We received a request to reset your Khao Hatke password. Enter this 6-digit verification code to continue.";

  const text = [
    `Hi ${params.name || "Foodie"},`,
    "",
    intro,
    "",
    `Your verification code: ${params.otp}`,
    "",
    "This code expires in 5 minutes and can only be used once.",
    "If you did not request this, you can safely ignore this email.",
    "",
    "— Khao Hatke",
  ].join("\n");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#0C0A09;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#FDFBF7;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0C0A09;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#16120E;border:1px solid #29221C;border-radius:20px;overflow:hidden;">
          <tr>
            <td style="padding:28px 32px 20px;border-bottom:1px solid #29221C;background:linear-gradient(135deg,#1C1510 0%,#14110E 100%);">
              <table role="presentation" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="width:40px;height:40px;border-radius:12px;background-color:#F97316;text-align:center;vertical-align:middle;font-size:20px;">
                    🍛
                  </td>
                  <td style="padding-left:12px;">
                    <div style="font-size:18px;font-weight:800;color:#FDFBF7;letter-spacing:-0.02em;">Khao Hatke</div>
                    <div style="font-size:11px;color:#A8A29E;">Find food. Compare deals. Eat better.</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h1 style="margin:0 0 12px;font-size:22px;font-weight:700;color:#FDFBF7;">${headline}</h1>
              <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#A8A29E;">
                Hi ${safeName},<br /><br />
                ${intro}
              </p>

              <div style="margin:24px 0;padding:20px;border-radius:14px;background-color:#0C0A09;border:1px solid rgba(249,115,22,0.35);text-align:center;">
                <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.14em;color:#F59E0B;font-weight:700;margin-bottom:8px;">
                  One-Time Verification Code
                </div>
                <div style="font-family:'Courier New',Courier,monospace;font-size:34px;font-weight:800;letter-spacing:0.22em;color:#FDFBF7;">
                  ${escapeHtml(params.otp)}
                </div>
              </div>

              <p style="margin:0 0 12px;font-size:13px;line-height:1.5;color:#A8A29E;">
                ⏱️ This code expires in <strong style="color:#FDFBF7;">5 minutes</strong> and allows up to 5 verification attempts.
              </p>
              <p style="margin:0;font-size:12px;line-height:1.5;color:#78716C;">
                If you didn&apos;t request this code, you can safely ignore this email. Never share this code with anyone.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px;background-color:#110E0B;border-top:1px solid #29221C;font-size:11px;color:#78716C;text-align:center;">
              © ${new Date().getFullYear()} Khao Hatke • Smart Food Discovery
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, html, text };
}

export async function sendOtpEmail(params: {
  to: string;
  name: string;
  otp: string;
  purpose: OtpPurpose;
}): Promise<void> {
  const { subject, html, text } = buildOtpEmailTemplate(params);
  await sendEmailMessage({
    to: params.to,
    subject,
    text,
    html,
  });
}

export async function sendWelcomeEmail(params: {
  to: string;
  name: string;
}): Promise<void> {
  const safeName = escapeHtml(params.name || "Foodie");
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";

  const subject = "Welcome to Khao Hatke!";
  const text = [
    `Hi ${params.name || "Foodie"},`,
    "",
    "Welcome to Khao Hatke! You're now signed in.",
    "Discover top restaurants, compare deals across platforms, and save your favorite spots.",
    "",
    `Explore now: ${appUrl}`,
    "",
    "— Team Khao Hatke",
  ].join("\n");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Welcome to Khao Hatke</title>
</head>
<body style="margin:0;padding:0;background-color:#0C0A09;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#FDFBF7;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0C0A09;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#16120E;border:1px solid #29221C;border-radius:20px;overflow:hidden;">
          <tr>
            <td style="padding:28px 32px 20px;border-bottom:1px solid #29221C;background:linear-gradient(135deg,#1C1510 0%,#14110E 100%);">
              <div style="font-size:20px;font-weight:800;color:#FDFBF7;">🍛 Khao Hatke</div>
              <div style="font-size:11px;color:#A8A29E;margin-top:4px;">Find food. Compare deals. Eat better.</div>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h1 style="margin:0 0 12px;font-size:22px;font-weight:700;color:#FDFBF7;">Welcome, ${safeName}!</h1>
              <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#A8A29E;">
                Your sign-in to <strong style="color:#FDFBF7;">Khao Hatke</strong> was successful. Start exploring curated restaurants, comparing deals, and saving your favorite places.
              </p>
              <a href="${escapeHtml(appUrl)}" style="display:inline-block;padding:12px 22px;border-radius:12px;background-color:#F97316;color:#FFFFFF;font-size:13px;font-weight:700;text-decoration:none;">
                Explore Restaurants
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px;background-color:#110E0B;border-top:1px solid #29221C;font-size:11px;color:#78716C;text-align:center;">
              © ${new Date().getFullYear()} Khao Hatke • Smart Food Discovery
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  await sendEmailMessage({
    to: params.to,
    subject,
    text,
    html,
  });
}
