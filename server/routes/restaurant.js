const express = require('express');
const router = express.Router();
const { getRestaurant, updateRestaurant } = require('../controllers/restaurantController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.get('/', getRestaurant);
router.put('/', authorize('admin'), updateRestaurant);

module.exports = router;
