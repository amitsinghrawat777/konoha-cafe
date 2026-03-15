const express = require('express');
const router = express.Router();
const { getOrders, createOrder, updateOrder, addItemsToOrder, getOrderStats } = require('../controllers/orderController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', getOrders);
router.get('/stats', getOrderStats);
router.post('/', createOrder);
router.put('/:id', updateOrder);
router.post('/:id/items', addItemsToOrder);

module.exports = router;
