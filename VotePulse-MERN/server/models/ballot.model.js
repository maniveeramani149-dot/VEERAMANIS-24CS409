import mongoose from 'mongoose';

const ballotSchema = new mongoose.Schema({
  pollId: { type: mongoose.Schema.Types.ObjectId, ref: 'Poll', required: true },
  candidateId: { type: mongoose.Schema.Types.ObjectId, ref: 'Candidate', required: true },
  castAt: { type: Date, default: Date.now, required: true },
}, { timestamps: true, versionKey: false, strict: 'throw' });

ballotSchema.index({ pollId:  1, candidateId: 1 });

export default mongoose.models.Ballot ?? mongoose.model('Ballot', ballotSchema);
