const mongoose = require('mongoose');

// A Booking is the hire request a client sends to an event manager (also Evana's lead record).
const BookingSchema = new mongoose.Schema({
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  managerId: { type: mongoose.Schema.Types.ObjectId, ref: 'EventManager', required: true },
  managerUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  eventType: { type: String, required: true, trim: true },
  eventDate: { type: Date, required: true },
  location: { type: String, required: true, trim: true },
  budget: { type: Number, min: 0 },
  details: { type: String, trim: true, default: '' },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'declined', 'completed', 'cancelled'],
    default: 'pending',
  },
  statusHistory: [{
    status: String,
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    at: { type: Date, default: Date.now },
  }],
}, { timestamps: true });

module.exports = mongoose.model('Booking', BookingSchema);
