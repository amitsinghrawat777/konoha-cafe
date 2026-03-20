const mongoose = require('mongoose');

const cancellationRemarkSchema = new mongoose.Schema({
  reason: { 
    type: String, 
    required: [true, 'Cancellation reason is required'], 
    trim: true,
    unique: true
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

module.exports = mongoose.model('CancellationRemark', cancellationRemarkSchema);
