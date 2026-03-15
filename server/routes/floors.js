const express = require('express');
const router = express.Router();
const { getFloors, createFloor, updateFloor, deleteFloor } = require('../controllers/floorController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', getFloors);
router.post('/', createFloor);
router.put('/:id', updateFloor);
router.delete('/:id', deleteFloor);

module.exports = router;
