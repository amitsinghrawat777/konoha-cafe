const express = require('express');
const {
  getAllDiscounts,
  createDiscount,
  updateDiscount,
  deleteDiscount
} = require('../controllers/discountController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getAllDiscounts)
  .post(authorize('admin'), createDiscount);

router.route('/:id')
  .put(authorize('admin'), updateDiscount)
  .delete(authorize('admin'), deleteDiscount);

module.exports = router;
