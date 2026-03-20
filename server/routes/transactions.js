const express = require('express');
const router = express.Router();
const { protect, restrictTo } = require('../middleware/auth');
const {
  getTransactions,
  getTransactionById,
  createTransaction,
  getTransactionSummary,
} = require('../controllers/transactionController');

router.use(protect);

router.get('/summary', getTransactionSummary);
router.get('/', getTransactions);
router.get('/:id', getTransactionById);
router.post('/', createTransaction);

module.exports = router;
