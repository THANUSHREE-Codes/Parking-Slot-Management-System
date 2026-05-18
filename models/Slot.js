import mongoose from 'mongoose';

const slotSchema = new mongoose.Schema({
  slotNumber: { type: String, required: true, unique: true },
  zone: { type: String, required: true },
  type: { type: String, enum: ['2-wheeler', '4-wheeler', 'heavy'], required: true },
  isOccupied: { type: Boolean, default: false },
  currentSession: { type: mongoose.Schema.Types.ObjectId, ref: 'Session', default: null }
}, { timestamps: true });

export default mongoose.model('Slot', slotSchema);
