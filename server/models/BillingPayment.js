const mongoose = require('mongoose');

const billingPaymentSchema = new mongoose.Schema({
  tenantId: { type: String, default: 'default', index: true },
  provider: { type: String, enum: ['stripe', 'mock'], default: 'stripe' },
  providerPaymentId: { type: String, required: true },
  providerInvoiceId: { type: String, default: '' },
  subscription: { type: mongoose.Schema.Types.ObjectId, ref: 'Subscription', default: null },
  invoice: { type: mongoose.Schema.Types.ObjectId, ref: 'BillingInvoice', default: null },
  amount: { type: Number, min: 0, default: 0 },
  currency: { type: String, default: 'NPR' },
  methodBrand: { type: String, default: '' },
  methodLast4: { type: String, default: '' },
  methodType: { type: String, default: '' },
  status: {
    type: String,
    enum: ['succeeded', 'failed', 'pending', 'refunded'],
    default: 'pending',
  },
  failureCode: { type: String, default: '' },
  failureMessage: { type: String, default: '' },
  paidAt: { type: Date, default: null },
  eventCreatedAt: { type: Date, default: null },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true });

billingPaymentSchema.index(
  { tenantId: 1, provider: 1, providerPaymentId: 1 },
  { unique: true }
);
billingPaymentSchema.index({ tenantId: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('BillingPayment', billingPaymentSchema);
