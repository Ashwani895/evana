const Notification = require('../models/Notification');
const Review = require('../models/Review');

const escapeRegex = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function notify(userId, title, message, type = 'info', link = '') {
  if (!userId) return null;
  try {
    return await Notification.create({ userId, title, message, type, link });
  } catch (err) {
    console.error('Failed to create notification:', err.message);
    return null;
  }
}

const toArray = (value) => {
  if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean);
  if (typeof value === 'string') return value.split(',').map((v) => v.trim()).filter(Boolean);
  return [];
};

// Mask a phone for public display: keep country code, first 2 and last 3
// digits of the subscriber number, e.g. +91 98••• ••210. Raw number is
// only returned to admin/self views (includePhone).
function maskPhone(phone) {
  const raw = String(phone || '').trim();
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length <= 5) return '•'.repeat(digits.length);
  let country = '';
  let subscriber = digits;
  if (raw.startsWith('+') && digits.length > 10) {
    country = `+${digits.slice(0, digits.length - 10)} `;
    subscriber = digits.slice(-10);
  }
  return `${country}${subscriber.slice(0, 2)}••• ••${subscriber.slice(-3)}`;
}

// Attach display name + rating summary to manager docs (plain objects).
async function decorateManagers(managers, { includeEmail = false, includePhone = false } = {}) {
  const list = managers.map((m) => (m.toObject ? m.toObject() : { ...m }));
  if (!list.length) return list;
  const ids = list.map((m) => m._id);
  const ratings = await Review.aggregate([
    { $match: { managerId: { $in: ids } } },
    { $group: { _id: '$managerId', averageRating: { $avg: '$rating' }, reviewCount: { $sum: 1 } } },
  ]);
  const byId = new Map(ratings.map((r) => [String(r._id), r]));
  return list.map((m) => {
    const user = m.userId && typeof m.userId === 'object' ? m.userId : null;
    const rating = byId.get(String(m._id));
    return {
      ...m,
      userId: user ? user._id : m.userId,
      username: user ? user.name : '',
      name: m.type === 'company' && m.companyName ? m.companyName : (user ? user.name : m.companyName || 'Event Manager'),
      // Manager account email is private: only admin/self views opt in.
      email: includeEmail && user ? user.email : undefined,
      // Phone is masked publicly so contact exchange happens via hire
      // request / chat contact-share (which admin tracks), not by scraping.
      phone: includePhone ? (m.phone || '') : undefined,
      maskedPhone: maskPhone(m.phone),
      hasPhone: Boolean(String(m.phone || '').trim()),
      services: m.services || [],
      eventTypes: m.eventTypes || [],
      averageRating: rating ? Math.round(rating.averageRating * 10) / 10 : null,
      reviewCount: rating ? rating.reviewCount : 0,
    };
  });
}

module.exports = { escapeRegex, notify, toArray, decorateManagers, maskPhone };
