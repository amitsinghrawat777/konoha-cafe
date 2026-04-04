const mongoose = require('mongoose');

const billingInvoiceSchema = new mongoose.Schema({
  tenantId: { type: String, default: 'default', index: true },
  provider: { type: String, enum: ['stripe', 'mock'], default: 'stripe' },
  providerInvoiceId: { type: String, required: true },
  providerSubscriptionId: { type: String, default: '' },
  subscription: { type: mongoose.Schema.Types.ObjectId, ref: 'Subscription', default: null },
  amountDue: { type: Number, min: 0, default: 0 },
  amountPaid: { type: Number, min: 0, default: 0 },
  currency: { type: String, default: 'NPR' },
  status: {
    type: String,
    enum: ['draft', 'open', 'paid', 'failed', 'void', 'uncollectible'],
    default: 'open',
  },
  hostedInvoiceUrl: { type: String, default: '' },
  invoicePdfUrl: { type: String, default: '' },
  periodStart: { type: Date, default: null },
  periodEnd: { type: Date, default: null },
  paidAt: { type: Date, default: null },
  eventCreatedAt: { type: Date, default: null },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true });

billingInvoiceSchema.index(
  { tenantId: 1, provider: 1, providerInvoiceId: 1 },
  { unique: true }
);
billingInvoiceSchema.index({ tenantId: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('BillingInvoice', billingInvoiceSchema);
