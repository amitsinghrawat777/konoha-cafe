const mongoose = require('mongoose');

const billingWebhookEventSchema = new mongoose.Schema({
  tenantId: { type: String, default: 'default', index: true },
  provider: { type: String, enum: ['stripe', 'mock'], default: 'stripe' },
  providerEventId: { type: String, required: true },
  eventType: { type: String, required: true },
  payloadHash: { type: String, default: '' },
  payload: { type: mongoose.Schema.Types.Mixed, default: {} },
  status: {
    type: String,
    enum: ['processing', 'processed', 'failed', 'ignored'],
    default: 'processing',
  },
  processedAt: { type: Date, default: null },
  error: { type: String, default: '' },
}, { timestamps: true });

billingWebhookEventSchema.index({ provider: 1, providerEventId: 1 }, { unique: true });
billingWebhookEventSchema.index({ tenantId: 1, eventType: 1, createdAt: -1 });

module.exports = mongoose.model('BillingWebhookEvent', billingWebhookEventSchema);
