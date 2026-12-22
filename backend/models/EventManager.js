const mongoose = require('mongoose');

const EventManagerSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  type: { type: String, enum: ['individual', 'company'], required: true },
  bio: { type: String, trim: true, default: '' },
  experience: { type: String, trim: true, default: '' },
  services: { type: [String], default: [] },
  eventTypes: { type: [String], default: [] },
  location: { type: String, trim: true, default: '' },
  phone: { type: String, trim: true, default: '' },
  website: { type: String, trim: true, default: '' },
  socialMedia: {
    instagram: { type: String, trim: true, default: '' },
    facebook: { type: String, trim: true, default: '' },
    linkedin: { type: String, trim: true, default: '' },
  },
  companyName: { type: String, trim: true, required: function required() { return this.type === 'company'; } },
  officeAddress: { type: String, trim: true, required: function required() { return this.type === 'company'; } },
  // Public listing requires approved === true (admin approval). status keeps the reason/state.
  approved: { type: Boolean, default: false },
  status: { type: String, enum: ['pending', 'approved', 'rejected', 'suspended'], default: 'pending' },
}, { timestamps: true });

module.exports = mongoose.model('EventManager', EventManagerSchema);
