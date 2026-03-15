const mongoose = require('mongoose');

const tableSchema = new mongoose.Schema({
  number: { type: Number, required: true, unique: true },
  name: { type: String, default: '' },
  capacity: { type: Number, required: true, default: 4 },
  status: { type: String, enum: ['free', 'occupied', 'booked', 'reserved'], default: 'free' },
  shape: { type: String, enum: ['round', 'square', 'rectangle'], default: 'square' },
  floor: { type: String, default: 'floor-1' },
  position: {
    x: { type: Number, default: 0 },
    y: { type: Number, default: 0 },
  },
  section: { type: String, default: 'main' },
  currentOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('Table', tableSchema);
