import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  passwordHash: { type: String, required: true, select: false, minlength: 20 },
  role: { type: String, enum: ['voter', 'admin'], default: 'voter', required: true },
  isActive: { type: Boolean, default: true, required: true },
}, { timestamps: true, versionKey: false });

userSchema.index({ email: 1 }, { unique: true });

export default mongoose.models.User ?? mongoose.model('User', userSchema);
