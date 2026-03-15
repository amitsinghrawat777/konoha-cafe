const express = require('express');
const router = express.Router();
const { getMenuItems, createMenuItem, updateMenuItem, deleteMenuItem, toggleAvailability } = require('../controllers/menuController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', getMenuItems);
router.post('/', createMenuItem);
router.put('/:id', updateMenuItem);
router.patch('/:id/toggle', toggleAvailability);
router.delete('/:id', deleteMenuItem);

module.exports = router;
