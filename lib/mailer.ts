import nodemailer, { type Transporter } from "nodemailer";
import { MEMORIES_2026 } from "@/data/memories";

let cachedTransporter: Transporter | null = null;

/**
 * Strictly escapes untrusted user input before interpolating into HTML emails.
 */
export function escapeHtml(unsafe: string): string {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Formats an ISO timestamp into a clean, human-friendly date & time string.
 */
function formatReadableTimestamp(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return isoString;
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(parsed);
}

/**
 * Looks up the signature accent hex color for a selected favorite month.
 */
function getMonthAccentHex(monthName?: string | null): string {
  if (!monthName) return "#fde68a";
  const found = MEMORIES_2026.find(
    (m) => m.monthName.toLowerCase() === monthName.trim().toLowerCase()
  );
  return found?.accentColor ?? "#fde68a";
}

interface MailerConfig {
  gmailUser: string;
  gmailAppPassword: string;
  notifyEmail: string;
}

function getMailerConfig(): MailerConfig {
  const gmailUser = process.env.GMAIL_USER?.trim();
  // Google displays 16-char App Passwords in 4-char blocks (`xxxx xxxx xxxx xxxx`);
  // stripping whitespace ensures both spaced and unspaced values authenticate cleanly.
  const rawAppPassword = process.env.GMAIL_APP_PASSWORD?.trim();
  const gmailAppPassword = rawAppPassword?.replace(/\s+/g, "");
  const notifyEmail = (process.env.NOTIFY_EMAIL?.trim() || gmailUser || "").trim();

  if (
    !gmailUser ||
    !gmailAppPassword ||
    gmailUser === "your_gmail_address@gmail.com" ||
    gmailAppPassword === "your_16_char_gmail_app_password"
  ) {
    throw new Error(
      "Gmail SMTP credentials are missing. Configure GMAIL_USER and your 16-character GMAIL_APP_PASSWORD (with Google 2-Step Verification enabled)."
    );
  }

  return {
    gmailUser,
    gmailAppPassword,
    notifyEmail,
  };
}

/**
 * Reusable Nodemailer transporter authenticated against Gmail SMTP over SSL (port 465).
 */
export function getMailTransporter(): Transporter {
  if (cachedTransporter) {
    return cachedTransporter;
  }

  const { gmailUser, gmailAppPassword } = getMailerConfig();

  cachedTransporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: gmailUser,
      pass: gmailAppPassword,
    },
  });

  return cachedTransporter;
}

export interface SendGiftReplyEmailParams {
  senderName?: string;
  favoriteMonth?: string | null;
  message: string;
  createdAt: string;
}

/**
 * Dispatches an editorial, mobile-friendly HTML email notification to NOTIFY_EMAIL
 * whenever a reply note is saved to Supabase `gift_responses`.
 */
export async function sendGiftReplyEmail({
  senderName = "Kelly",
  favoriteMonth,
  message,
  createdAt,
}: SendGiftReplyEmailParams): Promise<void> {
  const { gmailUser, notifyEmail } = getMailerConfig();
  const transporter = getMailTransporter();

  const cleanSender = senderName.trim() || "Guest";
  const cleanMonth = favoriteMonth?.trim() || "";
  const cleanMessage = message.trim();

  const safeSender = escapeHtml(cleanSender);
  const safeFavoriteMonth = cleanMonth ? escapeHtml(cleanMonth) : "Didn&#039;t pick just one";
  const safeMessageHtml = escapeHtml(cleanMessage).replace(/\r?\n/g, "<br />");
  const safeReadableDate = escapeHtml(formatReadableTimestamp(createdAt));
  const safePreheader = escapeHtml(
    cleanMessage.length > 110 ? `${cleanMessage.slice(0, 110)}...` : cleanMessage
  );

  const monthAccent = getMonthAccentHex(cleanMonth);

  const subject = cleanMonth
    ? `🎄 ${cleanSender} left you a Christmas note! (Favorite month: ${cleanMonth})`
    : `🎄 ${cleanSender} left you a note on 2026 Christmas Wrapped!`;

  const text = [
    `🎄 ${cleanSender} left a note under the tree!`,
    "",
    `From: ${cleanSender}`,
    `Favorite Month: ${cleanMonth || "Didn't pick just one"}`,
    `Sent: ${formatReadableTimestamp(createdAt)}`,
    "",
    "Note:",
    `“${cleanMessage}”`,
    "",
    "— Saved in Supabase (gift_responses)",
  ].join("\n");

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="dark light" />
    <meta name="supported-color-schemes" content="dark light" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#0b0e0d;color:#f5f5f4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
    <!-- Hidden Inbox Preview Preheader -->
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">
      “${safePreheader}” &#847; &#847; &#847; &#847; &#847; &#847; &#847; &#847; &#847; &#847;
    </div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#0b0e0d;width:100%;margin:0;padding:36px 14px;">
      <tr>
        <td align="center">
          <!-- Main Card Container -->
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:540px;width:100%;background-color:#131816;border:1px solid #26332e;border-radius:24px;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,0.65);">
            <!-- Festive Top Shimmer Accent Bar -->
            <tr>
              <td style="height:4px;background:linear-gradient(90deg,#34d399 0%,#fde68a 50%,#fb7185 100%);font-size:0;line-height:0;">
                &nbsp;
              </td>
            </tr>

            <!-- Hero Header -->
            <tr>
              <td align="center" style="padding:34px 28px 20px 28px;text-align:center;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td align="center" style="width:54px;height:54px;background-color:#1a2621;border:1px solid #2f473d;border-radius:16px;font-size:26px;line-height:54px;text-align:center;">
                      🎄
                    </td>
                  </tr>
                </table>

                <p style="margin:18px 0 6px 0;font-size:10px;font-weight:600;letter-spacing:0.26em;text-transform:uppercase;color:#6ee7b7;">
                  2026 Christmas Wrapped
                </p>

                <h1 style="margin:0;font-size:23px;font-weight:400;line-height:1.35;letter-spacing:0.01em;color:#ffffff;">
                  ${safeSender} left a note under the tree
                </h1>

                <p style="margin:8px 0 0 0;font-size:12px;font-weight:400;color:#8a9992;">
                  ${safeReadableDate}
                </p>
              </td>
            </tr>

            <!-- Metadata Summary Tiles (From & Favorite Month) -->
            <tr>
              <td style="padding:6px 26px 18px 26px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#18201d;border:1px solid #26332e;border-radius:16px;">
                  <tr>
                    <td width="46%" valign="top" style="padding:15px 16px;border-right:1px solid #26332e;">
                      <p style="margin:0 0 5px 0;font-size:10px;font-weight:600;letter-spacing:0.2em;text-transform:uppercase;color:#7c8c85;">
                        From
                      </p>
                      <p style="margin:0;font-size:15px;font-weight:500;color:#ffffff;">
                        ${safeSender} ❤️
                      </p>
                    </td>
                    <td width="54%" valign="top" style="padding:15px 16px;">
                      <p style="margin:0 0 5px 0;font-size:10px;font-weight:600;letter-spacing:0.2em;text-transform:uppercase;color:#7c8c85;">
                        Favorite Month
                      </p>
                      <p style="margin:0;font-size:15px;font-weight:500;color:${cleanMonth ? monthAccent : "#a3b0aa"};">
                        ${cleanMonth ? `✦ ${safeFavoriteMonth}` : safeFavoriteMonth}
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Stationary Message Card -->
            <tr>
              <td style="padding:0 26px 26px 26px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#1a1f1d;border:1px solid #2d3b35;border-radius:18px;">
                  <tr>
                    <td style="padding:24px 24px 26px 24px;">
                      <div style="font-family:Georgia,'Times New Roman',serif;font-size:38px;line-height:1;color:#fde68a;margin:0 0 6px 0;">
                        &ldquo;
                      </div>
                      <p style="margin:0;font-size:16px;font-weight:400;line-height:1.75;color:#f5f5f4;word-break:break-word;">
                        ${safeMessageHtml}
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Subtle Footer -->
            <tr>
              <td style="padding:18px 26px 24px 26px;border-top:1px solid #202a26;background-color:#101413;text-align:center;">
                <p style="margin:0;font-size:11px;letter-spacing:0.06em;color:#76857e;">
                  ✓ Saved safely to Supabase &bull; <span style="color:#9fb0a8;">gift_responses</span>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  await transporter.sendMail({
    from: `"2026 Christmas Wrapped 🎄" <${gmailUser}>`,
    to: notifyEmail,
    subject,
    text,
    html,
  });
}

export interface SendKeepAlivePingEmailParams {
  totalResponses: number;
  timestamp: string;
  dayOfYear: number;
}

/**
 * Dispatches the 5-day active heartbeat email confirming both Vercel and Supabase are healthy.
 */
export async function sendKeepAlivePingEmail({
  totalResponses,
  timestamp,
  dayOfYear,
}: SendKeepAlivePingEmailParams): Promise<void> {
  const { gmailUser, notifyEmail } = getMailerConfig();
  const transporter = getMailTransporter();

  const safeReadableDate = escapeHtml(formatReadableTimestamp(timestamp));
  const safeIso = escapeHtml(timestamp);

  // Keep exact required subject line
  const subject = "Server is active (5-day ping)";

  const text = [
    "2026 Christmas Wrapped — 5-Day Keep-Alive Report",
    "",
    "Status: Vercel server and Supabase database are online and active.",
    `Total Stored Replies: ${totalResponses}`,
    `Day of Year (UTC): ${dayOfYear}`,
    `Checked At: ${formatReadableTimestamp(timestamp)} (${timestamp})`,
  ].join("\n");

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="dark light" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#0b0e0d;color:#f5f5f4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">
      Supabase &amp; Vercel are healthy — ${totalResponses} stored reply(s) in gift_responses.
    </div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#0b0e0d;width:100%;margin:0;padding:34px 14px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:500px;width:100%;background-color:#131816;border:1px solid #26332e;border-radius:22px;overflow:hidden;">
            <tr>
              <td style="height:3px;background:linear-gradient(90deg,#10b981,#6ee7b7);font-size:0;line-height:0;">
                &nbsp;
              </td>
            </tr>

            <tr>
              <td style="padding:28px 26px 20px 26px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td style="background-color:#132a21;border:1px solid #1f4d3a;border-radius:999px;padding:5px 12px;font-size:10px;font-weight:600;letter-spacing:0.2em;text-transform:uppercase;color:#6ee7b7;">
                      ● Online &bull; 5-Day Keep-Alive
                    </td>
                  </tr>
                </table>

                <h2 style="margin:16px 0 8px 0;font-size:20px;font-weight:400;color:#ffffff;">
                  🎄 Christmas Wrapped Server is Active
                </h2>

                <p style="margin:0;font-size:13px;line-height:1.6;color:#98a8a1;">
                  Your scheduled Vercel cron queried Supabase (<code style="color:#d1fae5;background-color:#1b2622;padding:2px 6px;border-radius:5px;">gift_responses</code>) so your free-tier database never pauses from inactivity.
                </p>
              </td>
            </tr>

            <tr>
              <td style="padding:0 26px 24px 26px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#18201d;border:1px solid #26332e;border-radius:16px;">
                  <tr>
                    <td width="50%" style="padding:16px;border-right:1px solid #26332e;">
                      <p style="margin:0 0 4px 0;font-size:10px;font-weight:600;letter-spacing:0.18em;text-transform:uppercase;color:#7c8c85;">
                        Stored Replies
                      </p>
                      <p style="margin:0;font-size:22px;font-weight:500;color:#ffffff;">
                        ${totalResponses}
                      </p>
                    </td>
                    <td width="50%" style="padding:16px;">
                      <p style="margin:0 0 4px 0;font-size:10px;font-weight:600;letter-spacing:0.18em;text-transform:uppercase;color:#7c8c85;">
                        UTC Day of Year
                      </p>
                      <p style="margin:0;font-size:22px;font-weight:500;color:#6ee7b7;">
                        Day ${dayOfYear}
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <tr>
              <td style="padding:15px 26px 18px 26px;border-top:1px solid #202a26;background-color:#101413;">
                <p style="margin:0;font-size:11px;color:#76857e;">
                  Checked ${safeReadableDate} &bull; <span style="color:#5c6b64;">${safeIso}</span>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  await transporter.sendMail({
    from: `"Christmas Wrapped Monitor 🎄" <${gmailUser}>`,
    to: notifyEmail,
    subject,
    text,
    html,
  });
}
