const express = require('express');
const router = express.Router();
const {
  getCurrentSubscription,
  updateCurrentSubscription,
  changePlan,
  getSubscriptionInvoices,
  getSubscriptionPayments,
  getSubscriptionBillingHistory,
  handleStripeWebhook,
} = require('../controllers/subscriptionController');
const { protect, authorize } = require('../middleware/auth');

router.post('/webhooks/stripe', handleStripeWebhook);

router.use(protect);

router.get('/', getCurrentSubscription);
router.get('/invoices', getSubscriptionInvoices);
router.get('/payments', getSubscriptionPayments);
router.get('/billing-history', getSubscriptionBillingHistory);
router.post('/change-plan', authorize('admin'), changePlan);
router.put('/', authorize('admin'), updateCurrentSubscription);

module.exports = router;
