import mongoose from 'mongoose';

const pollSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, minlength: 3, maxlength: 200 },
  description: { type: String, trim: true, maxlength: 5000, default: '' },
  category: { type: String, trim: true, maxlength: 100, default: '' },
  status: { type: String, enum: ['draft', 'scheduled', 'open', 'closed'], default: 'draft', required: true },
  startsAt: { type: Date, required: true },
  endsAt: { type: Date, required: true, validate: { validator(value) { return !this.startsAt || value > this.startsAt; }, message: 'endsAt must be after startsAt.' } },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true, versionKey: false });

pollSchema.index({ status: 1, startsAt: 1, endsAt: 1 });
pollSchema.index({ createdBy: 1, createdAt: -1 });

export default mongoose.models.Poll ?? mongoose.model('Poll', pollSchema);
