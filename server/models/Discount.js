const mongoose = require('mongoose');

const discountSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: [true, 'Discount name is required'], 
    trim: true 
  },
  type: {
    type: String,
    enum: ['percentage', 'flat'],
    required: [true, 'Discount type is required']
  },
  value: {
    type: Number,
    required: [true, 'Discount value is required'],
    min: 0
  },
  minOrderValue: {
    type: Number,
    default: 0
  },
  maxDiscountAmount: {
    type: Number,
    default: null // Only relevant for percentage type
  },
  isActive: {
    type: Boolean,
    default: true
  },
  code: {
    type: String,
    uppercase: true,
    trim: true,
    unique: true,
    sparse: true
  }
}, { timestamps: true });

module.exports = mongoose.model('Discount', discountSchema);
