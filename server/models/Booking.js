const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  tableId: { type: mongoose.Schema.Types.ObjectId, ref: 'Table', required: true },
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', default: null },
  clientName: { type: String, required: true },
  clientPhone: { type: String, required: true },
  partySize: { type: Number, required: true, min: 1 },
  date: { type: Date, required: true },
  timeSlot: { type: String, required: true }, // "19:00"
  duration: { type: Number, default: 90 }, // minutes
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'seated', 'completed', 'cancelled', 'no-show'],
    default: 'pending',
  },
  notes: { type: String, default: '' },
  specialRequests: { type: String, default: '' },
  occasion: { type: String, default: '' },
  source: { type: String, enum: ['walk-in', 'phone', 'online', 'app'], default: 'phone' },
}, { timestamps: true });

module.exports = mongoose.model('Booking', bookingSchema);
