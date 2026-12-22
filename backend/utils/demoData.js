const bcrypt = require('bcryptjs');
const User = require('../models/User');
const EventManager = require('../models/EventManager');
const EventWork = require('../models/EventWorkModel');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const Notification = require('../models/Notification');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');

// Demo accounts all live on @evana.local so they can be removed in one go.
const CLIENTS = [
  { name: 'Aarav Sharma', email: 'client1@evana.local' },
  { name: 'Priya Nair', email: 'client2@evana.local' },
  { name: 'Rohan Mehta', email: 'client3@evana.local' },
  { name: 'Sneha Reddy', email: 'client4@evana.local' },
  { name: 'Vikram Joshi', email: 'client5@evana.local' },
];
const MANAGERS = [
  { name: 'Dream Events', email: 'dream@evana.local', type: 'company', companyName: 'Dream Events', officeAddress: 'MG Road, Bengaluru', location: 'Bengaluru', eventTypes: ['Weddings', 'Birthday Parties'], services: ['Decoration', 'Catering', 'Photography'], experience: '8 years', bio: 'Full-service wedding and celebration planners.', phone: '+91 90000 00001', work: { category: 'decoration', title: 'Royal Wedding Stage', description: 'A floral royal-themed wedding stage setup.', tags: ['wedding', 'floral'], images: ['https://images.unsplash.com/photo-1511578314322-379afb476865'] } },
  { name: 'Meera Patel', email: 'meera@evana.local', type: 'individual', location: 'Mumbai', eventTypes: ['Corporate Events', 'Conferences'], services: ['Catering', 'Venue Management'], experience: '6 years', bio: 'Corporate events and conferences, end to end.', phone: '+91 90000 00002', work: { category: 'catering', title: 'Corporate Gala Dinner', description: '500-guest corporate gala catering.', tags: ['corporate'], images: ['https://images.unsplash.com/photo-1531058020387-3be344556be6'] } },
  { name: 'Karan Singh', email: 'karan@evana.local', type: 'individual', location: 'Delhi', eventTypes: ['Concerts', 'Exhibitions'], services: ['Stage Setup', 'Live Music', 'Photography'], experience: '5 years', bio: 'Concerts, exhibitions and live shows.', phone: '+91 90000 00003', work: { category: 'entertainment', title: 'Open-Air Concert', description: 'Stage, sound and lighting for a 2,000-person concert.', tags: ['concert'], images: ['https://images.unsplash.com/photo-1524368535928-5b5e00ddc76b'] } },
  { name: 'Celebration Co', email: 'celebration@evana.local', type: 'company', companyName: 'Celebration Co', officeAddress: 'Anna Nagar, Chennai', location: 'Chennai', eventTypes: ['Birthday Parties', 'Weddings'], services: ['Decoration', 'Entertainment', 'Catering'], experience: '7 years', bio: 'Birthdays and weddings with a personal touch.', phone: '+91 90000 00004', work: { category: 'decoration', title: 'Pastel Birthday Setup', description: 'Balloon and pastel themed birthday decor.', tags: ['birthday'], images: ['https://images.unsplash.com/photo-1530103862676-de8c9debad1d'] } },
  { name: 'Ananya Iyer', email: 'ananya@evana.local', type: 'individual', location: 'Hyderabad', eventTypes: ['Weddings', 'Corporate Events'], services: ['Photography', 'Venue Management'], experience: '4 years', bio: 'Intimate weddings and corporate offsites.', phone: '+91 90000 00005', work: { category: 'photography', title: 'Heritage Wedding Shoot', description: 'Candid photography at a heritage venue.', tags: ['wedding', 'photo'], images: ['https://images.unsplash.com/photo-1519741497674-611481863552'] } },
  { name: 'Grand Gatherings', email: 'grand@evana.local', type: 'company', companyName: 'Grand Gatherings', officeAddress: 'Salt Lake, Kolkata', location: 'Kolkata', eventTypes: ['Conferences', 'Exhibitions', 'Concerts'], services: ['Stage Setup', 'Venue Management', 'Catering'], experience: '10 years', bio: 'Large-format conferences and exhibitions.', phone: '+91 90000 00006', work: { category: 'venue', title: 'Expo Hall Management', description: '3-day trade expo for 5,000 visitors.', tags: ['expo'], images: ['https://images.unsplash.com/photo-1540575467063-178a50c2df87'] } },
];

async function upsertUser({ name, email, password, role }) {
  const hashed = await bcrypt.hash(password, await bcrypt.genSalt(10));
  return User.findOneAndUpdate({ email: email.toLowerCase() },
    { $set: { name, password: hashed, role, isActive: true } },
    { upsert: true, new: true, setDefaultsOnInsert: true });
}

async function wipeAllNonAdmin() {
  const counts = {};
  counts.bookings = (await Booking.deleteMany({})).deletedCount;
  counts.reviews = (await Review.deleteMany({})).deletedCount;
  counts.works = (await EventWork.deleteMany({})).deletedCount;
  counts.managers = (await EventManager.deleteMany({})).deletedCount;
  counts.messages = (await Message.deleteMany({})).deletedCount;
  counts.conversations = (await Conversation.deleteMany({})).deletedCount;
  counts.notifications = (await Notification.deleteMany({})).deletedCount;
  counts.users = (await User.deleteMany({ role: { $ne: 'admin' } })).deletedCount;
  return counts;
}

async function clearDemo() {
  const demoUsers = await User.find({ email: /@evana\.local$/ });
  const ids = demoUsers.map((u) => u._id);
  const managers = await EventManager.find({ userId: { $in: ids } });
  const managerIds = managers.map((m) => m._id);
  const counts = {};
  counts.bookings = (await Booking.deleteMany({ $or: [{ clientId: { $in: ids } }, { managerId: { $in: managerIds } }] })).deletedCount;
  counts.reviews = (await Review.deleteMany({ $or: [{ clientId: { $in: ids } }, { managerId: { $in: managerIds } }] })).deletedCount;
  counts.works = (await EventWork.deleteMany({ userId: { $in: ids } })).deletedCount;
  counts.managers = (await EventManager.deleteMany({ userId: { $in: ids } })).deletedCount;
  const convs = await Conversation.find({ $or: [{ clientId: { $in: ids } }, { managerUserId: { $in: ids } }] }).select('_id');
  counts.messages = (await Message.deleteMany({ conversationId: { $in: convs.map((c) => c._id) } })).deletedCount;
  counts.conversations = (await Conversation.deleteMany({ _id: { $in: convs.map((c) => c._id) } })).deletedCount;
  counts.notifications = (await Notification.deleteMany({ userId: { $in: ids } })).deletedCount;
  counts.users = (await User.deleteMany({ _id: { $in: ids } })).deletedCount;
  return counts;
}

async function seedDemo() {
  const clients = [];
  for (const c of CLIENTS) clients.push(await upsertUser({ ...c, password: 'Client@123', role: 'client' }));
  const managers = [];
  for (const d of MANAGERS) {
    const user = await upsertUser({ name: d.name, email: d.email, password: 'Manager@123', role: 'event_manager' });
    const manager = await EventManager.findOneAndUpdate({ userId: user._id },
      { $set: { type: d.type, bio: d.bio, experience: d.experience, services: d.services, eventTypes: d.eventTypes, location: d.location, phone: d.phone, companyName: d.companyName, officeAddress: d.officeAddress, approved: true, status: 'approved' } },
      { upsert: true, new: true, setDefaultsOnInsert: true });
    managers.push(manager);
    await EventWork.findOneAndUpdate({ userId: user._id, title: d.work.title },
      { $set: { ...d.work, managerId: manager._id, status: 'approved' } },
      { upsert: true, new: true, setDefaultsOnInsert: true });
  }
  // Sample bookings across statuses so every admin tab has data.
  const day = 24 * 60 * 60 * 1000;
  const samples = [
    { client: 0, manager: 0, eventType: 'Weddings', inDays: 30, location: 'Bengaluru', budget: 250000, status: 'pending', details: 'Wedding for 300 guests, need full planning.' },
    { client: 1, manager: 1, eventType: 'Corporate Events', inDays: 14, location: 'Mumbai', budget: 150000, status: 'accepted', details: 'Annual company gala, 200 employees.' },
    { client: 2, manager: 2, eventType: 'Concerts', inDays: -10, location: 'Delhi', budget: 400000, status: 'completed', details: 'Open-air concert, stage and sound.' },
    { client: 3, manager: 3, eventType: 'Birthday Parties', inDays: 7, location: 'Chennai', budget: 60000, status: 'pending', details: 'Kids birthday, pastel theme.' },
  ];
  let bookings = 0;
  for (const s of samples) {
    const exists = await Booking.findOne({ clientId: clients[s.client]._id, managerId: managers[s.manager]._id, eventType: s.eventType });
    if (exists) continue;
    const booking = await Booking.create({ clientId: clients[s.client]._id, managerId: managers[s.manager]._id, managerUserId: managers[s.manager].userId, eventType: s.eventType, eventDate: new Date(Date.now() + s.inDays * day), location: s.location, budget: s.budget, details: s.details, status: s.status, statusHistory: [{ status: s.status, by: clients[s.client]._id }] });
    bookings += 1;
    if (s.status === 'completed') {
      await Review.create({ bookingId: booking._id, clientId: clients[s.client]._id, managerId: managers[s.manager]._id, rating: 5, comment: 'Fantastic execution, highly recommended!' });
    }
    await Notification.create({ userId: managers[s.manager].userId, title: 'New hire request', message: `${clients[s.client].name} sent you a hire request for ${s.eventType}.`, type: 'info', link: '/event-manager-dashboard' });
  }
  return { clients: clients.length, managers: managers.length, bookings };
}

module.exports = { wipeAllNonAdmin, clearDemo, seedDemo };
