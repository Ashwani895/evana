const mongoose = require('mongoose');
const eventWorkSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  managerId: { type: mongoose.Schema.Types.ObjectId, ref: 'EventManager' },
  category: { type: String, enum: ['photography','catering','decoration','entertainment','venue','other'], required: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, trim: true, default: '' },
  images: { type: [String], default: [] },
  tags: { type: [String], default: [] },
  status: { type: String, enum: ['pending','approved','rejected'], default: 'pending' },
}, { timestamps: true });
module.exports = mongoose.model('EventWork', eventWorkSchema);
