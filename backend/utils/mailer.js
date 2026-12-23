const nodemailer = require('nodemailer');

// Email is optional infrastructure. Two transports, in priority order:
//  1. Brevo HTTP API (BREVO_API_KEY) — works on hosts that block SMTP ports
//     (e.g. Render free tier blocks 25/465/587).
//  2. SMTP (SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS).
// MAIL_FROM format: "Evana <hello.evana@gmail.com>".
// Without either, sendMail logs and returns { sent: false } so the app
// never crashes; flows start sending once email is switched on.
let transporter = null;
function getTransporter() {
  if (transporter) return transporter;
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;
  const port = Number(SMTP_PORT || 587);
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
  return transporter;
}

const mailConfigured = () =>
  Boolean(process.env.BREVO_API_KEY || (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS));

function parseFrom() {
  const raw = process.env.MAIL_FROM || process.env.SMTP_USER || '';
  const match = String(raw).match(/^(.*?)\s*<([^>]+)>$/);
  if (match) return { name: match[1].trim() || 'Evana', email: match[2].trim() };
  return { name: 'Evana', email: String(raw).trim() };
}

async function sendViaBrevo({ to, subject, text, html }) {
  const sender = parseFrom();
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY, 'Content-Type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender,
      to: [{ email: to }],
      subject,
      textContent: text,
      htmlContent: html || (text ? `<p>${String(text).replace(/\n/g, '<br>')}</p>` : undefined),
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Brevo ${res.status}: ${body.slice(0, 200)}`);
  }
  return { sent: true, via: 'brevo' };
}

async function sendMail({ to, subject, text, html }) {
  if (!to) return { sent: false, reason: 'no-recipient' };
  try {
    if (process.env.BREVO_API_KEY) return await sendViaBrevo({ to, subject, text, html });
    const tx = getTransporter();
    if (!tx) {
      console.log(`[mail not configured] Would send to ${to}: ${subject}`);
      return { sent: false, reason: 'not-configured' };
    }
    await tx.sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER,
      to,
      subject,
      text,
      html: html || (text ? `<p>${String(text).replace(/\n/g, '<br>')}</p>` : undefined),
    });
    return { sent: true, via: 'smtp' };
  } catch (err) {
    console.error('Failed to send email:', err.message);
    return { sent: false, reason: err.message };
  }
}

// Best-effort email to a user id; never throws into the main flow.
async function emailUser(userId, subject, text) {
  try {
    const User = require('../models/User');
    const user = await User.findById(userId).select('email name');
    if (!user?.email) return { sent: false, reason: 'user-not-found' };
    const base = (process.env.CLIENT_URL || 'https://evana-6v92.vercel.app').split(',')[0].trim();
    return await sendMail({ to: user.email, subject, text: `${text}\n\nOpen Evana: ${base}` });
  } catch (err) {
    console.error('emailUser failed:', err.message);
    return { sent: false, reason: err.message };
  }
}

module.exports = { sendMail, emailUser, mailConfigured };
