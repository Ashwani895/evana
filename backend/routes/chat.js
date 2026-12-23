const express = require('express'); const router = express.Router();
const mongoose = require('mongoose');
const auth = require('../middleware/auth');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const EventManager = require('../models/EventManager');
const User = require('../models/User');
const { notify } = require('../utils/helpers');
const { emailUser } = require('../utils/mailer');

router.use(auth);

const managerDisplayName = (manager, user) =>
  manager && manager.type === 'company' && manager.companyName ? manager.companyName : (user ? user.name : 'Event Manager');

// Shape a conversation for the requesting user, naming the other party.
async function shapeConversation(conversation, meId) {
  const c = conversation.toObject ? conversation.toObject() : { ...conversation };
  const [client, manager, managerUser, unreadCount] = await Promise.all([
    User.findById(c.clientId).select('name email'),
    EventManager.findById(c.managerId).select('type companyName location'),
    User.findById(c.managerUserId).select('name email'),
    Message.countDocuments({ conversationId: c._id, receiverId: meId, read: false }),
  ]);
  const iAmClient = String(c.clientId) === String(meId);
  return {
    _id: c._id,
    clientId: c.clientId,
    managerId: c.managerId,
    managerUserId: c.managerUserId,
    lastMessageAt: c.lastMessageAt,
    lastMessagePreview: c.lastMessagePreview || '',
    unreadCount,
    // No email/phone here: contact details are exchanged only via an
    // explicit contact-card share in the thread (tracked for admin).
    otherParty: iAmClient
      ? { id: c.managerUserId, name: managerDisplayName(manager, managerUser), role: 'event_manager', location: manager?.location || '', companyName: manager?.companyName || '' }
      : { id: c.clientId, name: client?.name || 'Client', role: 'client', location: '', companyName: '' },
  };
}

async function findMine(id, meId) {
  if (!mongoose.isValidObjectId(id)) return null;
  const conversation = await Conversation.findById(id);
  if (!conversation) return null;
  const participant = String(conversation.clientId) === String(meId)
    || String(conversation.managerUserId) === String(meId);
  return participant ? conversation : 'forbidden';
}

// Start (or fetch) a conversation. Clients pass {managerId}; managers pass {clientId}.
router.post('/conversations', async (req, res) => {
  try {
    const { managerId, clientId } = req.body || {};
    let manager; let clientUserId;
    if (managerId) {
      if (!mongoose.isValidObjectId(managerId)) return res.status(404).json({ message: 'Event manager not found' });
      manager = await EventManager.findById(managerId);
      if (!manager) return res.status(404).json({ message: 'Event manager not found' });
      // New chats only with approved (public) managers; existing threads stay open.
      const existing = await Conversation.findOne({ clientId: req.user.id, managerId: manager._id });
      if (!existing && !(manager.approved && manager.status === 'approved')) {
        return res.status(404).json({ message: 'Event manager not found or not approved yet' });
      }
      if (String(manager.userId) === req.user.id) return res.status(400).json({ message: 'You cannot chat with yourself' });
      clientUserId = req.user.id;
    } else if (clientId) {
      manager = await EventManager.findOne({ userId: req.user.id });
      if (!manager) return res.status(403).json({ message: 'Register as an event manager first' });
      if (!mongoose.isValidObjectId(clientId)) return res.status(404).json({ message: 'Client not found' });
      const client = await User.findById(clientId).select('_id role');
      if (!client || client.role === 'admin') return res.status(404).json({ message: 'Client not found' });
      if (String(client._id) === req.user.id) return res.status(400).json({ message: 'You cannot chat with yourself' });
      clientUserId = client._id;
    } else {
      return res.status(400).json({ message: 'Provide managerId (to chat with a manager) or clientId (to chat with a client)' });
    }
    let conversation = await Conversation.findOne({ clientId: clientUserId, managerId: manager._id });
    let created = false;
    if (!conversation) {
      try {
        conversation = await Conversation.create({ clientId: clientUserId, managerId: manager._id, managerUserId: manager.userId });
        created = true;
      } catch (e) {
        if (e.code !== 11000) throw e; // lost a race: fetch the winner
        conversation = await Conversation.findOne({ clientId: clientUserId, managerId: manager._id });
      }
    }
    const data = await shapeConversation(conversation, req.user.id);
    return res.status(created ? 201 : 200).json({ message: created ? 'Conversation started' : 'Conversation found', data });
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Server error' }); }
});

router.get('/unread-count', async (req, res) => {
  try {
    const count = await Message.countDocuments({ receiverId: req.user.id, read: false });
    res.json({ unreadCount: count });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
});

router.get('/conversations', async (req, res) => {
  try {
    const conversations = await Conversation.find({
      $or: [{ clientId: req.user.id }, { managerUserId: req.user.id }],
    }).sort({ lastMessageAt: -1 }).limit(100);
    const data = await Promise.all(conversations.map((c) => shapeConversation(c, req.user.id)));
    res.json(data);
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
});

router.get('/conversations/:id/messages', async (req, res) => {
  try {
    const conversation = await findMine(req.params.id, req.user.id);
    if (!conversation) return res.status(404).json({ message: 'Conversation not found' });
    if (conversation === 'forbidden') return res.status(403).json({ message: 'You are not part of this conversation' });
    await Message.updateMany({ conversationId: conversation._id, receiverId: req.user.id, read: false }, { read: true });
    // Latest 500 messages, oldest-first for display.
    const messages = (await Message.find({ conversationId: conversation._id }).sort({ createdAt: -1 }).limit(500)).reverse();
    res.json({ conversation: await shapeConversation(conversation, req.user.id), messages });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
});

async function postMessage(req, res, fields, preview, notifyText) {
  const conversation = await findMine(req.params.id, req.user.id);
  if (!conversation) return res.status(404).json({ message: 'Conversation not found' });
  if (conversation === 'forbidden') return res.status(403).json({ message: 'You are not part of this conversation' });
  const receiverId = String(conversation.clientId) === req.user.id ? conversation.managerUserId : conversation.clientId;
  const alreadyUnread = await Message.countDocuments({ conversationId: conversation._id, receiverId, read: false });
  const message = await Message.create({ conversationId: conversation._id, senderId: req.user.id, receiverId, ...fields });
  conversation.lastMessageAt = message.createdAt;
  conversation.lastMessagePreview = preview.slice(0, 120);
  await conversation.save();
  // Notify/email on the first unread message only, not every message in a burst.
  if (!alreadyUnread || fields.type === 'contact') {
    await notify(receiverId, fields.type === 'contact' ? 'Contact shared' : 'New chat message', notifyText, 'info', `/chat/${conversation._id}`);
    emailUser(receiverId, fields.type === 'contact' ? 'Contact shared on Evana' : 'New message on Evana', notifyText);
  }
  return res.status(201).json({ message: 'Message sent', data: message });
}

router.post('/conversations/:id/messages', async (req, res) => {
  try {
    const text = String(req.body?.text || '').trim();
    if (!text) return res.status(400).json({ message: 'Message text is required' });
    if (text.length > 2000) return res.status(400).json({ message: 'Message must be 2000 characters or less' });
    return await postMessage(req, res, { type: 'text', text }, text, `${req.user.name} sent you a message on Evana.`);
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Server error' }); }
});

// Share a contact card in the chat. Every share is visible to the admin panel.
router.post('/conversations/:id/share-contact', async (req, res) => {
  try {
    const body = req.body || {};
    let phone = String(body.phone || '').trim();
    if (!phone) {
      const myProfile = await EventManager.findOne({ userId: req.user.id }).select('phone');
      phone = myProfile?.phone || '';
    }
    const contact = {
      name: String(body.name || req.user.name || '').trim(),
      email: String(body.email || req.user.email || '').trim(),
      phone,
    };
    if (contact.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email)) {
      return res.status(400).json({ message: 'Please provide a valid email address' });
    }
    if (contact.name.length > 80) return res.status(400).json({ message: 'Name is too long' });
    if (contact.phone && !/^[+()\d\s-]{7,20}$/.test(contact.phone)) {
      return res.status(400).json({ message: 'Please provide a valid phone number' });
    }
    if (!contact.phone && !contact.email) {
      return res.status(400).json({ message: 'Add a phone number or email to share your contact' });
    }
    return await postMessage(req, res,
      { type: 'contact', text: `${contact.name} shared their contact details`, contact },
      '📇 Shared contact details',
      `${req.user.name} shared their contact details with you on Evana.`);
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Server error' }); }
});

module.exports = router;
