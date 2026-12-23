const nodemailer = require('nodemailer');

// Email is optional infrastructure: configure SMTP_HOST/SMTP_PORT/SMTP_USER/
// SMTP_PASS (and optionally MAIL_FROM) to enable sending. Without them,
// sendMail logs and returns { sent: false } so the app never crashes and
// flows like password reset still work once SMTP is switched on.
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
  });
  return transporter;
}

const mailConfigured = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

async function sendMail({ to, subject, text, html }) {
  if (!to) return { sent: false, reason: 'no-recipient' };
  const tx = getTransporter();
  if (!tx) {
    console.log(`[mail not configured] Would send to ${to}: ${subject}`);
    return { sent: false, reason: 'not-configured' };
  }
  try {
    await tx.sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER,
      to,
      subject,
      text,
      html: html || (text ? `<p>${String(text).replace(/\n/g, '<br>')}</p>` : undefined),
    });
    return { sent: true };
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
