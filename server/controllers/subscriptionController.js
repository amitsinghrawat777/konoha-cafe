const crypto = require('crypto');
const Subscription = require('../models/Subscription');
const BillingInvoice = require('../models/BillingInvoice');
const BillingPayment = require('../models/BillingPayment');
const BillingWebhookEvent = require('../models/BillingWebhookEvent');

const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_TRIAL_DAYS = 14;

const PLAN_CATALOG = {
  trial: { amount: 0, billingCycle: 'trial' },
  starter: { amount: 39, billingCycle: 'monthly' },
  premium: { amount: 99, billingCycle: 'monthly' },
  enterprise: { amount: 299, billingCycle: 'monthly' },
};

const isFiniteNumber = (value) => Number.isFinite(Number(value));

const titleCase = (value = '') => {
  const str = String(value || '').trim();
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
};

const fromUnix = (value) => {
  if (!isFiniteNumber(value)) return null;
  return new Date(Number(value) * 1000);
};

const parseDate = (value, fallback = null) => {
  if (!value) return fallback;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? fallback : date;
};

const toMoneyUnit = (value, fallback = 0) => {
  if (!isFiniteNumber(value)) return fallback;
  const numeric = Number(value);
  if (Number.isInteger(numeric)) {
    return Number((numeric / 100).toFixed(2));
  }
  return numeric;
};

const mapSubscriptionStatus = (providerStatus = '') => {
  switch (String(providerStatus).toLowerCase()) {
    case 'trialing':
      return 'trialing';
    case 'active':
      return 'active';
    case 'past_due':
      return 'past_due';
    case 'unpaid':
      return 'unpaid';
    case 'canceled':
    case 'cancelled':
      return 'canceled';
    case 'incomplete_expired':
      return 'expired';
    default:
      return 'active';
  }
};

const mapInvoiceStatus = (providerStatus = '', eventType = '') => {
  const normalized = String(providerStatus).toLowerCase();
  if (normalized === 'paid' || eventType === 'invoice.paid') return 'paid';
  if (normalized === 'draft') return 'draft';
  if (normalized === 'open') return 'open';
  if (normalized === 'void') return 'void';
  if (normalized === 'uncollectible') return 'uncollectible';
  if (eventType === 'invoice.failed') return 'failed';
  return 'open';
};

const mapPaymentStatus = (eventType = '', providerStatus = '') => {
  if (eventType === 'invoice.paid' || String(providerStatus).toLowerCase() === 'paid') return 'succeeded';
  if (eventType === 'invoice.failed') return 'failed';
  return 'pending';
};

const mapPlanFromProvider = (payload = {}) => {
  const fallback = payload.metadata?.planCode || payload.metadata?.plan || payload.plan?.nickname || 'premium';
  const recurring = payload.items?.data?.[0]?.price?.recurring?.interval;
  const detectedPlan = String(fallback).toLowerCase();

  if (detectedPlan.includes('enterprise')) {
    return { plan: 'enterprise', billingCycle: recurring === 'year' ? 'yearly' : 'monthly' };
  }

  if (detectedPlan.includes('starter') || detectedPlan.includes('basic')) {
    return { plan: 'starter', billingCycle: recurring === 'year' ? 'yearly' : 'monthly' };
  }

  if (detectedPlan.includes('trial')) {
    return { plan: 'trial', billingCycle: 'trial' };
  }

  return { plan: 'premium', billingCycle: recurring === 'year' ? 'yearly' : 'monthly' };
};

const resolveTenantId = (req, payloadObject = null) => {
  const headerTenant = req.headers['x-tenant-id'];
  const payloadTenant = payloadObject?.metadata?.tenantId || payloadObject?.metadata?.tenant_id;
  const userTenant = req.user?.tenantId;
  return String(payloadTenant || headerTenant || userTenant || 'default');
};

const formatTimeLeft = (expiryDate) => {
  if (!expiryDate) return { days: 0, label: 'Not available' };

  const now = Date.now();
  const end = new Date(expiryDate).getTime();
  const diff = end - now;

  if (diff <= 0) return { days: 0, label: 'Expired' };

  const days = Math.ceil(diff / DAY_MS);
  return { days, label: `${days} day${days === 1 ? '' : 's'} left` };
};

const getPagination = (query = {}) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), 100);
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

const buildPagination = (page, limit, total, rowsCount) => {
  const totalPages = Math.max(Math.ceil(total / limit), 1);
  return {
    page,
    limit,
    total,
    totalPages,
    from: total === 0 ? 0 : (page - 1) * limit + 1,
    to: total === 0 ? 0 : (page - 1) * limit + rowsCount,
    hasPrev: page > 1,
    hasNext: page < totalPages,
  };
};

const serializeSubscription = (subscription) => {
  const expiresAt = subscription.currentPeriodEnd || subscription.endDate;
  const startedAt = subscription.currentPeriodStart || subscription.startDate;
  const timeLeft = formatTimeLeft(expiresAt);
  const normalizedPlan = subscription.plan === 'trial' ? 'trial' : subscription.plan;
  const normalizedStatus = subscription.status;

  return {
    id: subscription._id,
    tenantId: subscription.tenantId,
    subscriptionId: subscription.subscriptionId,
    provider: subscription.provider,
    providerSubscriptionId: subscription.providerSubscriptionId,
    plan: normalizedPlan,
    status: normalizedStatus,
    billingCycle: subscription.billingCycle,
    amount: subscription.amount,
    currency: subscription.currency,
    startedAt,
    expiresAt,
    trialEndsAt: subscription.trialEndsAt,
    cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
    autoRenew: subscription.autoRenew,
    pendingPlanCode: subscription.pendingPlanCode,
    pendingBillingCycle: subscription.pendingBillingCycle,
    sourceOfTruth: subscription.sourceOfTruth,
    timeLeft,
    createdAt: subscription.createdAt,
    updatedAt: subscription.updatedAt,
  };
};

const ensureSubscription = async (tenantId, updatedBy = null) => {
  let subscription = await Subscription.findOne({ tenantId }).sort('-createdAt');

  if (!subscription) {
    const startDate = new Date();
    const trialEnd = new Date(startDate.getTime() + DEFAULT_TRIAL_DAYS * DAY_MS);

    subscription = await Subscription.create({
      tenantId,
      scopeKey: tenantId,
      provider: 'stripe',
      plan: 'trial',
      status: 'trialing',
      billingCycle: 'trial',
      amount: 0,
      currency: 'NPR',
      startDate,
      currentPeriodStart: startDate,
      currentPeriodEnd: trialEnd,
      trialEndsAt: trialEnd,
      endDate: trialEnd,
      autoRenew: false,
      sourceOfTruth: 'webhook',
      updatedBy,
    });
  }

  const expiryDate = subscription.currentPeriodEnd || subscription.endDate;
  if (expiryDate && ['active', 'trialing'].includes(subscription.status)) {
    const isExpired = new Date(expiryDate).getTime() < Date.now();
    if (isExpired) {
      subscription.status = 'expired';
      await subscription.save();
    }
  }

  return subscription;
};

const buildPaymentMethodLabel = (payment) => {
  if (!payment) return '—';
  if (payment.methodBrand && payment.methodLast4) {
    return `${titleCase(payment.methodBrand)} •••• ${payment.methodLast4}`;
  }
  if (payment.methodType) return titleCase(payment.methodType);
  return '—';
};

const getPayloadString = (req) => {
  if (typeof req.rawBody === 'string' && req.rawBody.length) return req.rawBody;
  if (Buffer.isBuffer(req.body)) return req.body.toString('utf8');
  return JSON.stringify(req.body || {});
};

const verifyWebhookSignature = (req, payloadString) => {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return true;

  const signatureHeader = req.headers['stripe-signature'];
  if (!signatureHeader) return false;

  const expected = crypto.createHmac('sha256', secret).update(payloadString).digest('hex');
  const signatures = String(signatureHeader)
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => (part.startsWith('v1=') ? part.slice(3) : part));

  return signatures.includes(expected);
};

const upsertSubscriptionFromWebhook = async (tenantId, object) => {
  const providerSubscriptionId = object.id || object.subscription || '';
  const mapped = mapPlanFromProvider(object);
  const linePrice = object.items?.data?.[0]?.price || object.plan || {};
  const unitAmount = linePrice.unit_amount ?? linePrice.amount ?? 0;
  const periodStart = fromUnix(object.current_period_start) || parseDate(object.current_period_start) || new Date();
  const periodEnd = fromUnix(object.current_period_end)
    || parseDate(object.current_period_end)
    || new Date(Date.now() + DEFAULT_TRIAL_DAYS * DAY_MS);

  let subscription = await Subscription.findOne({
    tenantId,
    provider: 'stripe',
    providerSubscriptionId,
  });

  if (!subscription) {
    subscription = await Subscription.findOne({ tenantId }).sort('-createdAt');
  }

  if (!subscription) {
    subscription = new Subscription({ tenantId, scopeKey: tenantId });
  }

  subscription.tenantId = tenantId;
  subscription.scopeKey = tenantId;
  subscription.provider = 'stripe';
  subscription.providerCustomerId = object.customer || subscription.providerCustomerId;
  subscription.providerSubscriptionId = providerSubscriptionId || subscription.providerSubscriptionId;
  subscription.plan = mapped.plan;
  subscription.billingCycle = mapped.billingCycle;
  subscription.status = mapSubscriptionStatus(object.status);
  subscription.currency = String(object.currency || subscription.currency || 'NPR').toUpperCase();
  subscription.amount = toMoneyUnit(unitAmount, PLAN_CATALOG[mapped.plan]?.amount || subscription.amount || 0);
  subscription.startDate = periodStart;
  subscription.currentPeriodStart = periodStart;
  subscription.currentPeriodEnd = periodEnd;
  subscription.endDate = periodEnd;
  subscription.trialEndsAt = fromUnix(object.trial_end) || parseDate(object.trial_end) || subscription.trialEndsAt;
  subscription.cancelAtPeriodEnd = Boolean(object.cancel_at_period_end);
  subscription.canceledAt = fromUnix(object.canceled_at) || parseDate(object.canceled_at) || null;
  subscription.autoRenew = !subscription.cancelAtPeriodEnd;
  subscription.sourceOfTruth = 'webhook';
  subscription.metadata = {
    ...subscription.metadata,
    latestSubscriptionEventAt: new Date().toISOString(),
  };

  if (subscription.pendingPlanCode && subscription.plan === subscription.pendingPlanCode) {
    subscription.pendingPlanCode = '';
    subscription.pendingBillingCycle = '';
  }

  await subscription.save();
  return subscription;
};

const upsertInvoiceFromWebhook = async (tenantId, object, eventType) => {
  const providerInvoiceId = object.id || `invoice-${Date.now()}`;
  const providerSubscriptionId = object.subscription || '';
  const status = mapInvoiceStatus(object.status, eventType);
  const periodStart = fromUnix(object.period_start)
    || fromUnix(object.lines?.data?.[0]?.period?.start)
    || parseDate(object.period_start)
    || new Date();
  const periodEnd = fromUnix(object.period_end)
    || fromUnix(object.lines?.data?.[0]?.period?.end)
    || parseDate(object.period_end)
    || new Date();

  const subscription = providerSubscriptionId
    ? await Subscription.findOne({ tenantId, provider: 'stripe', providerSubscriptionId })
    : await Subscription.findOne({ tenantId }).sort('-createdAt');

  const invoice = await BillingInvoice.findOneAndUpdate(
    { tenantId, provider: 'stripe', providerInvoiceId },
    {
      $set: {
        tenantId,
        provider: 'stripe',
        providerInvoiceId,
        providerSubscriptionId,
        subscription: subscription?._id || null,
        amountDue: toMoneyUnit(object.amount_due, 0),
        amountPaid: toMoneyUnit(object.amount_paid, 0),
        currency: String(object.currency || subscription?.currency || 'NPR').toUpperCase(),
        status,
        hostedInvoiceUrl: object.hosted_invoice_url || '',
        invoicePdfUrl: object.invoice_pdf || '',
        periodStart,
        periodEnd,
        paidAt: fromUnix(object.status_transitions?.paid_at) || parseDate(object.status_transitions?.paid_at),
        eventCreatedAt: fromUnix(object.created) || new Date(),
        metadata: object.metadata || {},
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const providerPaymentId = object.payment_intent || object.charge || `${providerInvoiceId}:${eventType}`;
  await BillingPayment.findOneAndUpdate(
    { tenantId, provider: 'stripe', providerPaymentId },
    {
      $set: {
        tenantId,
        provider: 'stripe',
        providerPaymentId,
        providerInvoiceId,
        invoice: invoice._id,
        subscription: subscription?._id || null,
        amount: toMoneyUnit(object.amount_paid || object.amount_due, 0),
        currency: String(object.currency || subscription?.currency || 'NPR').toUpperCase(),
        methodBrand: object.metadata?.card_brand || '',
        methodLast4: object.metadata?.card_last4 || '',
        methodType: object.collection_method || object.metadata?.payment_method || '',
        status: mapPaymentStatus(eventType, object.status),
        failureCode: object.last_finalization_error?.code || object.metadata?.failure_code || '',
        failureMessage: object.last_finalization_error?.message || object.metadata?.failure_message || '',
        paidAt: fromUnix(object.status_transitions?.paid_at) || parseDate(object.status_transitions?.paid_at),
        eventCreatedAt: fromUnix(object.created) || new Date(),
        metadata: object.metadata || {},
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  if (subscription) {
    if (eventType === 'invoice.failed' && ['active', 'trialing'].includes(subscription.status)) {
      subscription.status = 'past_due';
    }

    if (eventType === 'invoice.paid' && ['past_due', 'unpaid', 'expired'].includes(subscription.status)) {
      subscription.status = 'active';
    }

    subscription.sourceOfTruth = 'webhook';
    await subscription.save();
  }
};

exports.getCurrentSubscription = async (req, res) => {
  try {
    const tenantId = resolveTenantId(req);
    const subscription = await ensureSubscription(tenantId, req.user?.id || null);
    res.json({ success: true, data: serializeSubscription(subscription) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateCurrentSubscription = async (req, res) => {
  try {
    const tenantId = resolveTenantId(req);
    const subscription = await ensureSubscription(tenantId, req.user?.id || null);
    const {
      plan,
      status,
      billingCycle,
      amount,
      currency,
      startDate,
      endDate,
      autoRenew,
      currentPeriodStart,
      currentPeriodEnd,
      trialEndsAt,
      cancelAtPeriodEnd,
    } = req.body;

    if (plan !== undefined) subscription.plan = plan;
    if (status !== undefined) subscription.status = status;
    if (billingCycle !== undefined) subscription.billingCycle = billingCycle;
    if (amount !== undefined) subscription.amount = Number(amount);
    if (currency !== undefined) subscription.currency = String(currency || '').toUpperCase();
    if (startDate !== undefined) subscription.startDate = parseDate(startDate, subscription.startDate);
    if (endDate !== undefined) subscription.endDate = parseDate(endDate, subscription.endDate);
    if (currentPeriodStart !== undefined) subscription.currentPeriodStart = parseDate(currentPeriodStart, subscription.currentPeriodStart);
    if (currentPeriodEnd !== undefined) subscription.currentPeriodEnd = parseDate(currentPeriodEnd, subscription.currentPeriodEnd);
    if (trialEndsAt !== undefined) subscription.trialEndsAt = parseDate(trialEndsAt, subscription.trialEndsAt);
    if (autoRenew !== undefined) subscription.autoRenew = Boolean(autoRenew);
    if (cancelAtPeriodEnd !== undefined) subscription.cancelAtPeriodEnd = Boolean(cancelAtPeriodEnd);

    if (subscription.plan === 'trial') {
      subscription.billingCycle = 'trial';
      subscription.status = 'trialing';
      subscription.amount = 0;
      subscription.autoRenew = false;
    }

    if (!subscription.currentPeriodStart || Number.isNaN(subscription.currentPeriodStart.getTime())) {
      return res.status(400).json({ success: false, message: 'Invalid currentPeriodStart' });
    }

    if (!subscription.currentPeriodEnd || Number.isNaN(subscription.currentPeriodEnd.getTime())) {
      return res.status(400).json({ success: false, message: 'Invalid currentPeriodEnd' });
    }

    if (subscription.currentPeriodEnd <= subscription.currentPeriodStart) {
      return res.status(400).json({ success: false, message: 'currentPeriodEnd must be after currentPeriodStart' });
    }

    if (['active', 'trialing'].includes(subscription.status) && subscription.currentPeriodEnd < new Date()) {
      subscription.status = 'expired';
    }

    subscription.sourceOfTruth = 'manual';
    subscription.updatedBy = req.user.id;
    await subscription.save();

    res.json({ success: true, data: serializeSubscription(subscription) });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.changePlan = async (req, res) => {
  try {
    const tenantId = resolveTenantId(req);
    const subscription = await ensureSubscription(tenantId, req.user?.id || null);

    const requestedPlan = String(req.body.plan || '').toLowerCase();
    const requestedCycle = String(req.body.billingCycle || '').toLowerCase();

    if (!PLAN_CATALOG[requestedPlan] || requestedPlan === 'trial') {
      return res.status(400).json({ success: false, message: 'Invalid plan. Allowed: starter, premium, enterprise.' });
    }

    if (!['monthly', 'yearly'].includes(requestedCycle)) {
      return res.status(400).json({ success: false, message: 'Invalid billingCycle. Allowed: monthly, yearly.' });
    }

    subscription.pendingPlanCode = requestedPlan;
    subscription.pendingBillingCycle = requestedCycle;
    subscription.sourceOfTruth = 'webhook';
    subscription.metadata = {
      ...subscription.metadata,
      pendingPlanRequestedAt: new Date().toISOString(),
      pendingPlanRequestedBy: req.user?.id || null,
    };
    await subscription.save();

    res.json({
      success: true,
      data: {
        subscription: serializeSubscription(subscription),
        requestedPlan: requestedPlan,
        requestedBillingCycle: requestedCycle,
        provider: 'stripe',
        status: 'pending_webhook_confirmation',
        message: 'Plan change initiated. The subscription will update after webhook confirmation.',
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getSubscriptionInvoices = async (req, res) => {
  try {
    const tenantId = resolveTenantId(req);
    const { page, limit, skip } = getPagination(req.query);
    const subscription = await ensureSubscription(tenantId, req.user?.id || null);

    const [total, rows] = await Promise.all([
      BillingInvoice.countDocuments({ tenantId }),
      BillingInvoice.find({ tenantId }).sort('-createdAt').skip(skip).limit(limit).lean(),
    ]);

    const invoiceIds = rows.map((row) => row._id);
    const payments = await BillingPayment.find({ tenantId, invoice: { $in: invoiceIds } })
      .sort('-createdAt')
      .lean();
    const paymentByInvoice = new Map();
    payments.forEach((payment) => {
      const key = String(payment.invoice);
      if (!paymentByInvoice.has(key)) paymentByInvoice.set(key, payment);
    });

    const planLabel = titleCase(subscription.plan || 'trial');
    const data = rows.map((invoice) => {
      const payment = paymentByInvoice.get(String(invoice._id));
      return {
        id: invoice._id,
        date: invoice.paidAt || invoice.periodEnd || invoice.createdAt,
        plan: planLabel,
        amount: invoice.amountPaid || invoice.amountDue || 0,
        currency: invoice.currency,
        method: buildPaymentMethodLabel(payment),
        type: invoice.status === 'paid' ? 'Payment' : invoice.status === 'failed' ? 'Failed' : titleCase(invoice.status),
        status: invoice.status,
        invoiceId: invoice.providerInvoiceId,
        hostedInvoiceUrl: invoice.hostedInvoiceUrl,
      };
    });

    res.json({
      success: true,
      data,
      pagination: buildPagination(page, limit, total, rows.length),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getSubscriptionPayments = async (req, res) => {
  try {
    const tenantId = resolveTenantId(req);
    const { page, limit, skip } = getPagination(req.query);

    const [total, rows] = await Promise.all([
      BillingPayment.countDocuments({ tenantId }),
      BillingPayment.find({ tenantId }).sort('-createdAt').skip(skip).limit(limit).lean(),
    ]);

    const data = rows.map((payment) => ({
      id: payment._id,
      paymentId: payment.providerPaymentId,
      invoiceId: payment.providerInvoiceId,
      amount: payment.amount,
      currency: payment.currency,
      status: payment.status,
      method: buildPaymentMethodLabel(payment),
      failureCode: payment.failureCode,
      failureMessage: payment.failureMessage,
      paidAt: payment.paidAt,
      createdAt: payment.createdAt,
    }));

    res.json({
      success: true,
      data,
      pagination: buildPagination(page, limit, total, rows.length),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getSubscriptionBillingHistory = exports.getSubscriptionInvoices;

exports.handleStripeWebhook = async (req, res) => {
  const payloadString = getPayloadString(req);

  try {
    if (!verifyWebhookSignature(req, payloadString)) {
      return res.status(401).json({ success: false, message: 'Invalid webhook signature' });
    }

    const event = typeof req.body === 'object' && !Buffer.isBuffer(req.body)
      ? req.body
      : JSON.parse(payloadString || '{}');
    const eventType = event.type;
    const eventId = event.id || `${eventType || 'event'}:${Date.now()}`;
    const object = event.data?.object || {};
    const tenantId = resolveTenantId(req, object);

    if (!eventType) {
      return res.status(400).json({ success: false, message: 'Missing event type' });
    }

    const payloadHash = crypto.createHash('sha256').update(payloadString).digest('hex');

    const existing = await BillingWebhookEvent.findOne({ provider: 'stripe', providerEventId: eventId });
    if (existing && existing.status === 'processed') {
      return res.json({ success: true, deduplicated: true });
    }

    const webhookEvent = existing || await BillingWebhookEvent.create({
      tenantId,
      provider: 'stripe',
      providerEventId: eventId,
      eventType,
      payloadHash,
      payload: event,
      status: 'processing',
    });

    if (!existing) {
      webhookEvent.payload = event;
      webhookEvent.payloadHash = payloadHash;
      webhookEvent.status = 'processing';
      await webhookEvent.save();
    }

    switch (eventType) {
      case 'subscription.created':
      case 'subscription.updated': {
        await upsertSubscriptionFromWebhook(tenantId, object);
        webhookEvent.status = 'processed';
        break;
      }
      case 'invoice.paid':
      case 'invoice.failed': {
        await upsertInvoiceFromWebhook(tenantId, object, eventType);
        webhookEvent.status = 'processed';
        break;
      }
      default:
        webhookEvent.status = 'ignored';
        webhookEvent.error = '';
    }

    webhookEvent.processedAt = new Date();
    await webhookEvent.save();

    return res.json({ success: true, received: true, type: eventType });
  } catch (error) {
    try {
      const event = typeof req.body === 'object' && !Buffer.isBuffer(req.body)
        ? req.body
        : JSON.parse(payloadString || '{}');
      const eventId = event.id || `failed:${Date.now()}`;
      const eventType = event.type || 'unknown';
      const tenantId = resolveTenantId(req, event.data?.object || {});

      await BillingWebhookEvent.findOneAndUpdate(
        { provider: 'stripe', providerEventId: eventId },
        {
          $set: {
            tenantId,
            provider: 'stripe',
            providerEventId: eventId,
            eventType,
            payloadHash: crypto.createHash('sha256').update(payloadString).digest('hex'),
            payload: event,
            status: 'failed',
            processedAt: new Date(),
            error: error.message,
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    } catch (persistError) {
      // Best-effort persistence only.
    }

    return res.status(500).json({ success: false, message: error.message });
  }
};
