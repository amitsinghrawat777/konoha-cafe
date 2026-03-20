const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  transactionId: {
    type: String,
    unique: true,
  },
  orderId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
  orderNumber:{ type: String },
  clientId:   { type: mongoose.Schema.Types.ObjectId, ref: 'Client', default: null },
  clientName: { type: String, default: 'Walk-in Guest' },
  amount:     { type: Number, required: true },
  method:     { type: String, enum: ['cash', 'card', 'upi', 'razorpay'], required: true },
  status:     { type: String, enum: ['success', 'failed', 'refunded'], default: 'success' },
  referenceId:{ type: String, default: '' }, // Manual UPI / Card ID entered by staff
  razorpayPaymentId: { type: String, default: '' },
  notes:      { type: String, default: '' },
}, { timestamps: true });

// Auto-generate a readable TXN id before saving
transactionSchema.pre('save', async function (next) {
  if (this.isNew && !this.transactionId) {
    const count = await mongoose.model('Transaction').countDocuments();
    const dateStr = new Date().toISOString().slice(0,10).replace(/-/g, '');
    this.transactionId = `TXN-${dateStr}-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

module.exports = mongoose.model('Transaction', transactionSchema);
