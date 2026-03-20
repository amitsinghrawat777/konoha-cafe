const mongoose = require('mongoose');

const printStationSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: [true, 'Print station name is required'], 
    trim: true 
  },
  type: {
    type: String,
    enum: ['network', 'usb', 'bluetooth'],
    default: 'network'
  },
  interface: {
    type: String,
    required: [true, 'Interface (IP or Path) is required'],
    trim: true
  },
  status: {
    type: Boolean,
    default: true
  },
  paperWidth: {
    type: Number,
    default: 80 // 80mm or 58mm
  }
}, { timestamps: true });

module.exports = mongoose.model('PrintStation', printStationSchema);
