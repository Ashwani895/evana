process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const bcrypt = require('bcryptjs');

let mongo; let app;
const User = require('../models/User');

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  app = require('../index');
  await User.create({ name: 'Admin', email: 'admin@test.local', password: await bcrypt.hash('Admin@123', 10), role: 'admin' });
});
after(async () => { await mongoose.disconnect(); await mongo.stop(); });

const auth = (token) => ({ Authorization: `Bearer ${token}` });
let adminToken, clientToken, managerToken, managerId, bookingId;

test('register cannot self-assign admin; login returns server role', async () => {
  const reg = await request(app).post('/api/auth/register')
    .send({ name: 'Client One', email: 'client@test.local', password: 'Client@123', role: 'admin' }).expect(201);
  assert.equal(reg.body.user.role, 'client');
  clientToken = reg.body.token;
  const admin = await request(app).post('/api/auth/login')
    .send({ email: 'admin@test.local', password: 'Admin@123' }).expect(200);
  assert.equal(admin.body.user.role, 'admin');
  adminToken = admin.body.token;
});

test('non-admin is forbidden from admin API', async () => {
  await request(app).get('/api/admin/stats').set(auth(clientToken)).expect(403);
  await request(app).get('/api/admin/stats').expect(401);
});

test('manager registers pending, hidden publicly until admin approves', async () => {
  const reg = await request(app).post('/api/auth/register')
    .send({ name: 'Mgr One', email: 'mgr@test.local', password: 'Manager@123' }).expect(201);
  managerToken = reg.body.token;
  const created = await request(app).post('/api/event-manager/register').set(auth(managerToken))
    .send({ type: 'individual', bio: 'Weddings', experience: '5 years', services: ['Decoration'],
      eventTypes: ['Weddings'], location: 'Bengaluru', phone: '+91 90000 00001', website: '', socialMedia: { instagram: '@mgr' } })
    .expect(201);
  managerId = created.body.data._id;
  assert.equal(created.body.data.status, 'pending');
  assert.deepEqual(created.body.data.eventTypes, ['Weddings']);
  const beforeApproval = await request(app).get('/api/event-manager').expect(200);
  assert.equal(beforeApproval.body.length, 0);
  await request(app).patch(`/api/admin/managers/${managerId}/approval`).set(auth(adminToken))
    .send({ action: 'approve' }).expect(200);
  const afterApproval = await request(app).get('/api/event-manager?eventType=Weddings&location=bengaluru').expect(200);
  assert.equal(afterApproval.body.length, 1);
  assert.equal(afterApproval.body[0].username, 'Mgr One');
  const detail = await request(app).get(`/api/event-manager/${managerId}`).expect(200);
  assert.equal(detail.body.manager.name, 'Mgr One');
});

test('booking lifecycle, notifications and review', async () => {
  const date = new Date().toISOString(); // today, so it can be completed
  const created = await request(app).post('/api/bookings').set(auth(clientToken))
    .send({ managerId, eventType: 'Weddings', eventDate: date, location: 'Bengaluru', budget: 100000, details: '300 guests' })
    .expect(201);
  bookingId = created.body.data._id;
  assert.equal(created.body.data.status, 'pending');

  const mgrNotes = await request(app).get('/api/notifications').set(auth(managerToken)).expect(200);
  assert.ok(mgrNotes.body.notifications.some((n) => n.title === 'New hire request'));

  // Client cannot accept own booking; manager can.
  await request(app).patch(`/api/bookings/${bookingId}/status`).set(auth(clientToken)).send({ status: 'accepted' }).expect(403);
  await request(app).patch(`/api/bookings/${bookingId}/status`).set(auth(managerToken)).send({ status: 'accepted' }).expect(200);
  await request(app).patch(`/api/bookings/${bookingId}/status`).set(auth(managerToken)).send({ status: 'completed' }).expect(200);

  const mine = await request(app).get('/api/bookings/mine').set(auth(clientToken)).expect(200);
  assert.equal(mine.body[0].status, 'completed');
  const clientNotes = await request(app).get('/api/notifications').set(auth(clientToken)).expect(200);
  assert.ok(clientNotes.body.unreadCount >= 2);

  await request(app).post(`/api/bookings/${bookingId}/review`).set(auth(clientToken))
    .send({ rating: 5, comment: 'Great!' }).expect(201);
  await request(app).post(`/api/bookings/${bookingId}/review`).set(auth(clientToken))
    .send({ rating: 5 }).expect(409);
  const list = await request(app).get('/api/event-manager').expect(200);
  assert.equal(list.body[0].averageRating, 5);
});

test('admin stats/bookings/leads and user disable', async () => {
  const stats = await request(app).get('/api/admin/stats').set(auth(adminToken)).expect(200);
  assert.equal(stats.body.bookings, 1);
  assert.equal(stats.body.bookingsByStatus.completed, 1);
  const leads = await request(app).get('/api/admin/bookings?status=completed').set(auth(adminToken)).expect(200);
  assert.equal(leads.body.length, 1);
  assert.equal(leads.body[0].clientName, 'Client One');
  const users = await request(app).get('/api/admin/users?search=client@test').set(auth(adminToken)).expect(200);
  await request(app).patch(`/api/admin/users/${users.body[0].id}/active`).set(auth(adminToken)).send({ isActive: false }).expect(200);
  await request(app).post('/api/auth/login').send({ email: 'client@test.local', password: 'Client@123' }).expect(403);
});

test('manager registration without location is rejected', async () => {
  const reg = await request(app).post('/api/auth/register')
    .send({ name: 'No City', email: 'nocity@test.local', password: 'Manager@123' }).expect(201);
  await request(app).post('/api/event-manager/register').set(auth(reg.body.token))
    .send({ type: 'individual', bio: 'x', experience: '1 year', services: [], eventTypes: ['Weddings'] })
    .expect(400);
});

test('chat, contact share, and admin contact-shares visibility', async () => {
  const reg = await request(app).post('/api/auth/register')
    .send({ name: 'Chat Client', email: 'chatclient@test.local', password: 'Client@123' }).expect(201);
  const chatClientToken = reg.body.token;

  const started = await request(app).post('/api/chat/conversations').set(auth(chatClientToken))
    .send({ managerId }).expect(201);
  const conversationId = started.body.data._id;
  assert.equal(started.body.data.otherParty.name, 'Mgr One');

  // Starting again returns the same conversation.
  const again = await request(app).post('/api/chat/conversations').set(auth(chatClientToken))
    .send({ managerId }).expect(200);
  assert.equal(again.body.data._id, conversationId);

  await request(app).post(`/api/chat/conversations/${conversationId}/messages`).set(auth(chatClientToken))
    .send({ text: 'Hi, are you available in June?' }).expect(201);
  await request(app).post(`/api/chat/conversations/${conversationId}/messages`).set(auth(managerToken))
    .send({ text: 'Yes! Share your details and we can talk.' }).expect(201);

  const thread = await request(app).get(`/api/chat/conversations/${conversationId}/messages`)
    .set(auth(chatClientToken)).expect(200);
  assert.equal(thread.body.messages.length, 2);
  assert.equal(thread.body.conversation.otherParty.location, 'Bengaluru');

  const managerList = await request(app).get('/api/chat/conversations').set(auth(managerToken)).expect(200);
  assert.equal(managerList.body.length, 1);
  assert.equal(managerList.body[0].otherParty.name, 'Chat Client');

  // Manager shares contact card (phone defaults from manager profile).
  const shared = await request(app).post(`/api/chat/conversations/${conversationId}/share-contact`)
    .set(auth(managerToken)).send({}).expect(201);
  assert.equal(shared.body.data.type, 'contact');
  assert.equal(shared.body.data.contact.email, 'mgr@test.local');
  assert.equal(shared.body.data.contact.phone, '+91 90000 00001');

  // Admin sees who shared contact with whom.
  const shares = await request(app).get('/api/admin/contact-shares').set(auth(adminToken)).expect(200);
  assert.equal(shares.body.length, 1);
  assert.equal(shares.body[0].sender.email, 'mgr@test.local');
  assert.equal(shares.body[0].receiver.email, 'chatclient@test.local');
  assert.equal(shares.body[0].contact.phone, '+91 90000 00001');
  const stats = await request(app).get('/api/admin/stats').set(auth(adminToken)).expect(200);
  assert.equal(stats.body.contactShares, 1);
  await request(app).get('/api/admin/contact-shares').set(auth(chatClientToken)).expect(403);

  // Outsider cannot read or post in the conversation.
  const outsider = await request(app).post('/api/auth/register')
    .send({ name: 'Outsider', email: 'outsider@test.local', password: 'Client@123' }).expect(201);
  await request(app).get(`/api/chat/conversations/${conversationId}/messages`)
    .set(auth(outsider.body.token)).expect(403);
  await request(app).post(`/api/chat/conversations/${conversationId}/messages`)
    .set(auth(outsider.body.token)).send({ text: 'sneaky' }).expect(403);
});

test('forgot/reset password flow', async () => {
  const crypto = require('crypto');
  // Unknown email: same generic response, no account leak, no token in body.
  const unknown = await request(app).post('/api/auth/forgot-password')
    .send({ email: 'nobody@test.local' }).expect(200);
  assert.match(unknown.body.message, /If an account/);
  assert.equal(unknown.body.token, undefined);
  // Known email: generic response; token hash stored, raw token not returned.
  await request(app).post('/api/auth/register')
    .send({ name: 'Reset User', email: 'reset@test.local', password: 'Client@123' }).expect(201);
  const known = await request(app).post('/api/auth/forgot-password')
    .send({ email: 'reset@test.local' }).expect(200);
  assert.equal(known.body.message, unknown.body.message);
  const stored = await User.findOne({ email: 'reset@test.local' });
  assert.ok(stored.resetPasswordTokenHash);
  assert.ok(stored.resetPasswordExpires > new Date());
  // Invalid token rejected.
  await request(app).post('/api/auth/reset-password')
    .send({ token: 'not-a-real-token', password: 'NewPass@123' }).expect(400);
  // Full flow with a known token (as delivered by email).
  const rawToken = crypto.randomBytes(32).toString('hex');
  stored.resetPasswordTokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  stored.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
  await stored.save();
  await request(app).post('/api/auth/reset-password')
    .send({ token: rawToken, password: 'NewPass@123' }).expect(200);
  // Token is single-use and old password no longer works.
  await request(app).post('/api/auth/reset-password')
    .send({ token: rawToken, password: 'Other@123' }).expect(400);
  await request(app).post('/api/auth/login')
    .send({ email: 'reset@test.local', password: 'Client@123' }).expect(400);
  const relogin = await request(app).post('/api/auth/login')
    .send({ email: 'reset@test.local', password: 'NewPass@123' }).expect(200);
  assert.equal(relogin.body.user.email, 'reset@test.local');
});

test('audit fixes: validation, privacy and invalid ids', async () => {
  // clientToken's account was disabled in an earlier test; use a fresh client.
  const fresh = await request(app).post('/api/auth/register')
    .send({ name: 'Audit Client', email: 'audit@test.local', password: 'Client@123' }).expect(201);
  const auditToken = fresh.body.token;
  // Invalid email / short name rejected with 400, not 500.
  await request(app).post('/api/auth/register').send({ name: 'X', email: 'bad', password: 'Client@123' }).expect(400);
  await request(app).post('/api/auth/register').send({ name: 'Ok Name', email: 'not-an-email', password: 'Client@123' }).expect(400);
  // Public manager list must not expose account emails or raw phone:
  // phone is masked (country + first 2 + last 3 digits), hasPhone flags it.
  const list = await request(app).get('/api/event-manager').expect(200);
  assert.equal(list.body[0].email, undefined);
  assert.equal(list.body[0].phone, undefined);
  assert.equal(list.body[0].maskedPhone, '+91 90••• ••001');
  assert.equal(list.body[0].hasPhone, true);
  assert.ok(!JSON.stringify(list.body).includes('90000 00001'));
  // Public detail is masked the same way.
  const detail = await request(app).get(`/api/event-manager/${managerId}`).expect(200);
  assert.equal(detail.body.manager.phone, undefined);
  assert.equal(detail.body.manager.email, undefined);
  assert.equal(detail.body.manager.maskedPhone, '+91 90••• ••001');
  assert.ok(!JSON.stringify(detail.body).includes('90000 00001'));
  // Admin and the manager themself still see the full phone.
  const adminList = await request(app).get('/api/admin/managers').set(auth(adminToken)).expect(200);
  assert.equal(adminList.body.find((m) => String(m._id) === String(managerId)).phone, '+91 90000 00001');
  const me = await request(app).get('/api/event-manager/me').set(auth(managerToken)).expect(200);
  assert.equal(me.body.phone, '+91 90000 00001');
  // Chat otherParty must not leak email; contact cards remain the mechanism.
  const convs = await request(app).get('/api/chat/conversations').set(auth(managerToken)).expect(200);
  assert.ok(convs.body.length > 0);
  assert.equal(convs.body[0].otherParty.email, undefined);
  // Invalid ObjectIds return 404, not 500.
  await request(app).patch('/api/bookings/not-an-id/status').set(auth(auditToken)).send({ status: 'cancelled' }).expect(404);
  await request(app).patch('/api/notifications/not-an-id/read').set(auth(auditToken)).expect(404);
  await request(app).delete('/api/admin/reviews/not-an-id').set(auth(adminToken)).expect(404);
  await request(app).get('/api/eventworks/manager/not-an-id').expect(200);
  // Manager profile requires bio/eventTypes/services; website scheme is normalized.
  const reg = await request(app).post('/api/auth/register')
    .send({ name: 'Empty Profile', email: 'empty@test.local', password: 'Manager@123' }).expect(201);
  await request(app).post('/api/event-manager/register').set(auth(reg.body.token))
    .send({ type: 'individual', location: 'Pune' }).expect(400);
  const created = await request(app).post('/api/event-manager/register').set(auth(reg.body.token))
    .send({ type: 'individual', bio: 'Parties', experience: '2 years', services: ['DJ'],
      eventTypes: ['Birthday Parties'], location: 'Pune', website: 'example.com' }).expect(201);
  assert.match(created.body.data.website, /^https:\/\/example\.com\/?$/);
  // Cannot chat with a pending (unapproved) manager.
  await request(app).post('/api/chat/conversations').set(auth(auditToken))
    .send({ managerId: created.body.data._id }).expect(404);
  // Fractional review rating rejected; unread-count endpoint works.
  await request(app).post(`/api/bookings/${bookingId}/review`).set(auth(auditToken))
    .send({ rating: 4.5 }).expect(400);
  const unread = await request(app).get('/api/chat/unread-count').set(auth(managerToken)).expect(200);
  assert.equal(typeof unread.body.unreadCount, 'number');
  // Future booking cannot be completed before its date.
  const future = await request(app).post('/api/bookings').set(auth(auditToken))
    .send({ managerId, eventType: 'Weddings', eventDate: new Date(Date.now() + 30 * 864e5).toISOString(), location: 'Bengaluru' })
    .expect(201);
  await request(app).patch(`/api/bookings/${future.body.data._id}/status`).set(auth(managerToken)).send({ status: 'accepted' }).expect(200);
  await request(app).patch(`/api/bookings/${future.body.data._id}/status`).set(auth(managerToken)).send({ status: 'completed' }).expect(400);
});
