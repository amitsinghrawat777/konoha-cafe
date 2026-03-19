const express = require('express');
const router = express.Router();
const inventoryController = require('../controllers/inventoryController');
const upload = require('../middleware/inventoryUpload');

router.get('/logs/all', inventoryController.getAllLogs);

// Basic CRUD routes — image upload on create & update
router.get('/', inventoryController.getAllItems);
router.post('/', upload.single('image'), inventoryController.createItem);
router.put('/:id', upload.single('image'), inventoryController.updateItem);
router.delete('/:id', inventoryController.deleteItem);
router.get('/:id/logs', inventoryController.getItemLogs);

// specific action to adjust stock
router.post('/:id/adjust', inventoryController.adjustStock);

module.exports = router;
