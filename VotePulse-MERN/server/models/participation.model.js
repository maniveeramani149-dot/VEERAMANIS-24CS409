import mongoose from 'mongoose';

const participationSchema = new mongoose.Schema({
  voterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  pollId: { type: mongoose.Schema.Types.ObjectId, ref: 'Poll', required: true },
  participatedAt: { type: Date, default: Date.now, required: true },
}, { timestamps: true, versionKey: false });

participationSchema.index({ voterId: 1, pollId: 1 }, { unique: true });
participationSchema.index({ pollId: 1, participatedAt: -1 });

export default mongoose.models.Participation ?? mongoose.model('Participation', participationSchema);
