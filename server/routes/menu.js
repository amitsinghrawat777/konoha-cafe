const express = require('express');
const router = express.Router();
const { getMenuItems, createMenuItem, updateMenuItem, deleteMenuItem, toggleAvailability } = require('../controllers/menuController');
const { protect } = require('../middleware/auth');

const upload = require('../middleware/menuUpload');

// Public route — customers can browse menu without auth
router.get('/', getMenuItems);

// Protected routes — only staff/admin
router.use(protect);
router.post('/', upload.single('image'), createMenuItem);
router.put('/:id', upload.single('image'), updateMenuItem);
router.patch('/:id/toggle', toggleAvailability);
router.delete('/:id', deleteMenuItem);

module.exports = router;
