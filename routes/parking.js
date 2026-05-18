import express from 'express';
import Slot from '../models/Slot.js';
import Session from '../models/Session.js';

const router = express.Router();

// Configuration for fees
const FEES = {
  '2-wheeler': 20,
  '4-wheeler': 50,
  'heavy': 100
};

// Initialize Slots (for testing/setup)
router.post('/init', async (req, res) => {
  try {
    const slots = [];
    const zones = ['A', 'B', 'C'];
    const types = ['2-wheeler', '4-wheeler', 'heavy'];
    
    // Create 10 slots per zone
    for (let z = 0; z < zones.length; z++) {
      for (let i = 1; i <= 10; i++) {
        slots.push({
          slotNumber: `${zones[z]}-${i}`,
          zone: zones[z],
          type: types[z % 3], // Zone A: 2-wheeler, B: 4-wheeler, C: heavy
          isOccupied: false
        });
      }
    }
    
    await Slot.deleteMany({});
    await Session.deleteMany({});
    await Slot.insertMany(slots);
    
    res.json({ message: 'Slots initialized successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all slots status
router.get('/slots', async (req, res) => {
  try {
    const slots = await Slot.find().populate('currentSession');
    res.json(slots);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Record Entry
router.post('/entry', async (req, res) => {
  try {
    const { vehicleNumber, vehicleType } = req.body;
    if (!vehicleNumber || !vehicleType) {
      return res.status(400).json({ error: 'Vehicle number and type are required' });
    }

    // Atomic assignment using findOneAndUpdate
    const slot = await Slot.findOneAndUpdate(
      { type: vehicleType, isOccupied: false },
      { isOccupied: true },
      { new: true }
    );

    if (!slot) {
      return res.status(404).json({ error: 'No available slots for this vehicle type' });
    }

    const session = new Session({
      vehicleNumber,
      vehicleType,
      slot: slot._id,
      entryTime: new Date(),
      status: 'active'
    });

    await session.save();
    
    // update slot with session
    slot.currentSession = session._id;
    await slot.save();

    res.json({ message: 'Entry recorded successfully', slot, session });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Record Exit
router.post('/exit', async (req, res) => {
  try {
    const { vehicleNumber } = req.body;
    
    const session = await Session.findOne({ vehicleNumber, status: 'active' }).populate('slot');
    if (!session) {
      return res.status(404).json({ error: 'Active session not found for this vehicle' });
    }

    session.exitTime = new Date();
    session.status = 'completed';
    
    const durationMs = session.exitTime - session.entryTime;
    const hours = Math.ceil(durationMs / (1000 * 60 * 60)); // minimum 1 hour
    session.fee = Math.max(1, hours) * FEES[session.vehicleType];
    
    await session.save();

    // Free the slot
    await Slot.findByIdAndUpdate(session.slot._id, {
      isOccupied: false,
      currentSession: null
    });

    res.json({ message: 'Exit recorded successfully', session });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get History
router.get('/history', async (req, res) => {
  try {
    const { vehicleNumber, startDate, endDate } = req.query;
    let query = {};
    
    if (vehicleNumber) {
      query.vehicleNumber = new RegExp(vehicleNumber, 'i');
    }
    
    if (startDate || endDate) {
      query.entryTime = {};
      if (startDate) query.entryTime.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.entryTime.$lte = end;
      }
    }

    const sessions = await Session.find(query).populate('slot').sort({ createdAt: -1 });
    res.json(sessions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
