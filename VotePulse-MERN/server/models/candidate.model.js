import mongoose from 'mongoose';

const candidateSchema = new mongoose.Schema({
  pollId: { type: mongoose.Schema.Types.ObjectId, ref: 'Poll', required: true, index: true },
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 150 },
  description: { type: String, trim: true, maxlength: 2000, default: '' },
  displayOrder: { type: Number, min: 0, default: 0, required: true },
}, { timestamps: true, versionKey: false });

candidateSchema.index({ pollId: 1, displayOrder: 1 });

export default mongoose.models.Candidate ?? mongoose.model('Candidate', candidateSchema);
