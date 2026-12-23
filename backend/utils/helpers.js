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

// Attach display name + rating summary to manager docs (plain objects).
async function decorateManagers(managers, { includeEmail = false } = {}) {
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
      services: m.services || [],
      eventTypes: m.eventTypes || [],
      averageRating: rating ? Math.round(rating.averageRating * 10) / 10 : null,
      reviewCount: rating ? rating.reviewCount : 0,
    };
  });
}

module.exports = { escapeRegex, notify, toArray, decorateManagers };
