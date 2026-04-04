const express = require('express');
const {
  getAllPrintStations,
  getAdminPrintStations,
  createPrintStation,
  updatePrintStation,
  deletePrintStation
} = require('../controllers/printStationController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getAllPrintStations)
  .post(authorize('admin'), createPrintStation);

router.route('/admin')
  .get(authorize('admin'), getAdminPrintStations);

router.route('/:id')
  .put(authorize('admin'), updatePrintStation)
  .delete(authorize('admin'), deletePrintStation);

module.exports = router;
