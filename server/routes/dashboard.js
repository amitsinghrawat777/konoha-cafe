const express = require('express');
const router = express.Router();
const { getDashboardStats, getRevenueChart } = require('../controllers/dashboardController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/stats', getDashboardStats);
router.get('/revenue-chart', getRevenueChart);

module.exports = router;
