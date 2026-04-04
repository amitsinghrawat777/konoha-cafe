const mongoose = require('mongoose');

const TRIAL_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

const subscriptionSchema = new mongoose.Schema({
  // Tenant scope key (defaults to single-tenant local dev value).
  tenantId: { type: String, default: 'default', index: true },
  scopeKey: { type: String, default: 'default' },
  provider: {
    type: String,
    enum: ['stripe', 'mock'],
    default: 'stripe',
  },
  providerCustomerId: {
    type: String,
    default: '',
  },
  providerSubscriptionId: {
    type: String,
    default: '',
  },
  subscriptionId: {
    type: String,
    unique: true,
  },
  plan: {
    type: String,
    enum: ['trial', 'starter', 'premium', 'enterprise'],
    default: 'trial',
  },
  status: {
    type: String,
    enum: ['trialing', 'active', 'past_due', 'unpaid', 'canceled', 'expired'],
    default: 'trialing',
  },
  billingCycle: {
    type: String,
    enum: ['trial', 'monthly', 'yearly'],
    default: 'trial',
  },
  amount: {
    type: Number,
    min: 0,
    default: 0,
  },
  currency: {
    type: String,
    default: 'NPR',
  },
  startDate: {
    type: Date,
    default: Date.now,
    required: true,
  },
  currentPeriodStart: {
    type: Date,
    default: Date.now,
  },
  currentPeriodEnd: {
    type: Date,
    default: () => new Date(Date.now() + TRIAL_DAYS * DAY_MS),
  },
  trialEndsAt: {
    type: Date,
    default: () => new Date(Date.now() + TRIAL_DAYS * DAY_MS),
  },
  endDate: {
    type: Date,
    default: () => new Date(Date.now() + TRIAL_DAYS * DAY_MS),
    required: true,
  },
  cancelAtPeriodEnd: {
    type: Boolean,
    default: false,
  },
  canceledAt: {
    type: Date,
    default: null,
  },
  autoRenew: {
    type: Boolean,
    default: false,
  },
  pendingPlanCode: {
    type: String,
    default: '',
  },
  pendingBillingCycle: {
    type: String,
    default: '',
  },
  sourceOfTruth: {
    type: String,
    enum: ['webhook', 'manual'],
    default: 'webhook',
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
}, { timestamps: true });

subscriptionSchema.index({ tenantId: 1, status: 1, endDate: 1 });
subscriptionSchema.index(
  { tenantId: 1, provider: 1, providerSubscriptionId: 1 },
  { unique: true, sparse: true }
);

subscriptionSchema.pre('save', async function (next) {
  if (this.isNew && !this.subscriptionId) {
    const count = await mongoose.model('Subscription').countDocuments();
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    this.subscriptionId = `SUB-${dateStr}-${String(count + 1).padStart(4, '0')}`;
  }

  if (!this.scopeKey) {
    this.scopeKey = this.tenantId || 'default';
  }

  if (this.currentPeriodEnd && (!this.endDate || this.endDate.getTime() !== this.currentPeriodEnd.getTime())) {
    this.endDate = this.currentPeriodEnd;
  }

  if (!this.currentPeriodStart) {
    this.currentPeriodStart = this.startDate;
  }

  if (!this.currentPeriodEnd) {
    this.currentPeriodEnd = this.endDate;
  }

  if (this.plan === 'trial' && !this.trialEndsAt) {
    this.trialEndsAt = this.endDate;
  }

  next();
});

module.exports = mongoose.model('Subscription', subscriptionSchema);
