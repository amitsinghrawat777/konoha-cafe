const express = require('express');
const router = express.Router();
const { getMenuItems, createMenuItem, updateMenuItem, deleteMenuItem, toggleAvailability } = require('../controllers/menuController');
const { protect } = require('../middleware/auth');

const upload = require('../middleware/menuUpload');

router.use(protect);
router.get('/', getMenuItems);
router.post('/', upload.single('image'), createMenuItem);
router.put('/:id', upload.single('image'), updateMenuItem);
router.patch('/:id/toggle', toggleAvailability);
router.delete('/:id', deleteMenuItem);

module.exports = router;
