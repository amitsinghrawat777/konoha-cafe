const mongoose = require('mongoose');

const clientSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Name is required'] },
  phone: { type: String, required: [true, 'Phone is required'], unique: true },
  email: { type: String, lowercase: true, default: '' },
  totalVisits: { type: Number, default: 0 },
  totalSpent: { type: Number, default: 0 },
  lastVisit: { type: Date, default: null },
  notes: { type: String, default: '' },
  tags: [{ type: String }],
  isVIP: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model('Client', clientSchema);
