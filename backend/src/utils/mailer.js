import nodemailer from 'nodemailer';

let customMailHandlerForTests = null;

export function setMailHandlerForTests(fn) {
  customMailHandlerForTests = fn;
}

export function isSmtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

export async function sendEmail({ to, subject, html, text }) {
  if (customMailHandlerForTests) {
    return customMailHandlerForTests({ to, subject, html, text });
  }

  if (!isSmtpConfigured()) {
    throw new Error('SMTP credentials are not configured (set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM)');
  }

  const port = Number(process.env.SMTP_PORT || 587);
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  const info = await transporter.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to,
    subject,
    text,
    html,
  });

  return { messageId: info.messageId || 'sent', accepted: info.accepted || [to] };
}
