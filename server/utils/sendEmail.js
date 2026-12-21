import nodemailer from 'nodemailer';

let transporter;

function getTransporter() {
  if (transporter) return transporter;
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) return null;
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return transporter;
}

/**
 * Sends email when SMTP is configured. In development without SMTP, the
 * message (including any reset token) is printed to the server console so
 * the flow remains testable. Production never exposes tokens in API replies.
 */
export async function sendEmail({ to, subject, text, html }) {
  const mailer = getTransporter();
  if (!mailer) {
    console.info('\n──────── EMAIL (development preview, SMTP not configured) ────────');
    console.info({ to, subject, text });
    console.info('──────────────────────────────────────────────────────────────────\n');
    return { delivered: false, preview: true };
  }
  await mailer.sendMail({
    from: process.env.MAIL_FROM || 'BloodBridge <no-reply@bloodbridge.dev>',
    to,
    subject,
    text,
    html,
  });
  return { delivered: true };
}
