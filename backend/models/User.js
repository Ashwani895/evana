const mongoose = require('mongoose');
const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2 },
  email: { type: String, required: true, unique: true, trim: true, lowercase: true },
  password: { type: String, required: true, minlength: 6 },
  role: { type: String, enum: ['client','event_manager','eventManager','admin'], default: 'client' },
  isActive: { type: Boolean, default: true },
  resetPasswordTokenHash: { type: String, default: '' },
  resetPasswordExpires: { type: Date, default: null },
}, { timestamps: true });
UserSchema.methods.normalizedRole = function(){ return this.role==='eventManager'?'event_manager':this.role; };
UserSchema.methods.toSafeJSON = function(){ return { id:this._id, name:this.name, email:this.email, role:this.normalizedRole(), isActive:this.isActive, createdAt:this.createdAt }; };
module.exports = mongoose.model('User', UserSchema);
