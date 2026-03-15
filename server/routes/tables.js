const express = require('express');
const router = express.Router();
const { getTables, createTable, updateTable, updateTableStatus, deleteTable } = require('../controllers/tableController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', getTables);
router.post('/', createTable);
router.put('/:id', updateTable);
router.patch('/:id/status', updateTableStatus);
router.delete('/:id', deleteTable);

module.exports = router;
