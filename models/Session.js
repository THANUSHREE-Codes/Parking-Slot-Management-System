import mongoose from 'mongoose';

const sessionSchema = new mongoose.Schema({
  vehicleNumber: { type: String, required: true },
  vehicleType: { type: String, enum: ['2-wheeler', '4-wheeler', 'heavy'], required: true },
  slot: { type: mongoose.Schema.Types.ObjectId, ref: 'Slot', required: true },
  entryTime: { type: Date, default: Date.now },
  exitTime: { type: Date, default: null },
  fee: { type: Number, default: 0 },
  status: { type: String, enum: ['active', 'completed'], default: 'active' }
}, { timestamps: true });

export default mongoose.model('Session', sessionSchema);
