const express = require('express');
const router = express.Router();
const remarkController = require('../controllers/remarkController');

// GET all remarks
router.get('/', remarkController.getAllRemarks);

// POST a new remark
router.post('/', remarkController.createRemark);

// PUT update a remark
router.put('/:id', remarkController.updateRemark);

// DELETE a remark
router.delete('/:id', remarkController.deleteRemark);

module.exports = router;
