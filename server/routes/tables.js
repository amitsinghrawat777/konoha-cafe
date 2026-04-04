const express = require('express');
const router = express.Router();
const { getTables, createTable, updateTable, updateTableStatus, deleteTable } = require('../controllers/tableController');
const { protect } = require('../middleware/auth');

// Public routes — customers can view tables & call waiter
router.get('/', getTables);

router.post('/call-waiter', async (req, res) => {
  try {
    const { tableNumber } = req.body;
    if (!tableNumber) return res.status(400).json({ success: false, message: 'tableNumber is required' });
    req.io.emit('waiterCalled', { tableNumber, time: new Date() });
    res.json({ success: true, message: `Waiter called for table ${tableNumber}` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Protected routes — only staff/admin
router.use(protect);
router.post('/', createTable);
router.put('/:id', updateTable);
router.patch('/:id/status', updateTableStatus);
router.delete('/:id', deleteTable);

module.exports = router;
