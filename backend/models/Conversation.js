const mongoose = require('mongoose');

// One conversation thread between a client and an event manager.
const ConversationSchema = new mongoose.Schema({
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  managerId: { type: mongoose.Schema.Types.ObjectId, ref: 'EventManager', required: true },
  managerUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  lastMessageAt: { type: Date, default: Date.now },
  lastMessagePreview: { type: String, default: '' },
}, { timestamps: true });

ConversationSchema.index({ clientId: 1, managerId: 1 }, { unique: true });

module.exports = mongoose.model('Conversation', ConversationSchema);
