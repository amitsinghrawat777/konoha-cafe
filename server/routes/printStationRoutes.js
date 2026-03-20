const express = require('express');
const router = express.Router();
const printStationController = require('../controllers/printStationController');

// GET all print stations
router.get('/', printStationController.getAllPrintStations);

// POST a new print station
router.post('/', printStationController.createPrintStation);

// PUT update a print station
router.put('/:id', printStationController.updatePrintStation);

// DELETE a print station
router.delete('/:id', printStationController.deletePrintStation);

module.exports = router;
