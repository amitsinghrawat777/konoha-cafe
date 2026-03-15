const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Name is required'] },
  role: {
    type: String,
    required: true,
    enum: ['manager', 'waiter', 'chef', 'bartender', 'host', 'cashier', 'delivery'],
  },
  phone: { type: String, required: true, unique: true },
  email: { type: String, lowercase: true, default: '' },
  avatar: { type: String, default: '' },
  salary: { type: Number, default: 0 },
  joinDate: { type: Date, default: Date.now },
  schedule: {
    monday: { start: String, end: String, off: { type: Boolean, default: false } },
    tuesday: { start: String, end: String, off: { type: Boolean, default: false } },
    wednesday: { start: String, end: String, off: { type: Boolean, default: false } },
    thursday: { start: String, end: String, off: { type: Boolean, default: false } },
    friday: { start: String, end: String, off: { type: Boolean, default: false } },
    saturday: { start: String, end: String, off: { type: Boolean, default: false } },
    sunday: { start: String, end: String, off: { type: Boolean, default: true } },
  },
  isActive: { type: Boolean, default: true },
  notes: { type: String, default: '' },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
}, { timestamps: true });

module.exports = mongoose.model('Employee', employeeSchema);
