const express = require('express');
const router = express.Router();
const { getOrders, createOrder, updateOrder, addItemsToOrder, getOrderStats, removeOrderItem } = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/auth');
const Order = require('../models/Order');

// ─── Public routes — customer QR ordering ────────────────────────
router.post('/customer', createOrder);

router.get('/track/:id', async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('tableId', 'number name section')
      .populate('items.menuItemId', 'name image');
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    // Include computed pendingAmount in response
    const data = order.toJSON();
    res.json({ success: true, data });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// ─── Protected routes — staff/admin ──────────────────────────────
router.use(protect);
router.get('/', getOrders);
router.get('/stats', getOrderStats);
router.post('/', authorize('admin', 'counter'), createOrder);
router.put('/:id', updateOrder);
router.post('/:id/items', authorize('admin', 'counter'), addItemsToOrder);
router.delete('/:id/items/:itemId', authorize('admin', 'counter'), removeOrderItem);

module.exports = router;
