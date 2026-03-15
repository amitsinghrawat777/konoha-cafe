const express = require('express');
const router = express.Router();
const { getOrders, createOrder, updateOrder, addItemsToOrder, getOrderStats } = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.get('/', getOrders);
router.get('/stats', getOrderStats);
router.post('/', authorize('admin', 'counter'), createOrder);
router.put('/:id', updateOrder);
router.post('/:id/items', authorize('admin', 'counter'), addItemsToOrder);

module.exports = router;
