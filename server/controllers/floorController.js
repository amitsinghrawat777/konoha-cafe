const Floor = require('../models/Floor');
const Table = require('../models/Table');

exports.getFloors = async (req, res) => {
  try {
    const floors = await Floor.find({ isActive: true }).sort('order');
    res.json({ success: true, data: floors });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.createFloor = async (req, res) => {
  try {
    const floor = await Floor.create(req.body);
    res.status(201).json({ success: true, data: floor });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

exports.updateFloor = async (req, res) => {
  try {
    const floor = await Floor.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!floor) return res.status(404).json({ success: false, message: 'Floor not found' });
    res.json({ success: true, data: floor });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

exports.deleteFloor = async (req, res) => {
  try {
    const floor = await Floor.findById(req.params.id);
    if (!floor) return res.status(404).json({ success: false, message: 'Floor not found' });

    const remaining = await Floor.countDocuments({ isActive: true, _id: { $ne: req.params.id } });
    if (remaining === 0) return res.status(400).json({ success: false, message: 'Cannot delete the last floor' });

    // Move tables to the first remaining floor
    const fallback = await Floor.findOne({ isActive: true, _id: { $ne: req.params.id } }).sort('order');
    if (fallback) {
      await Table.updateMany({ floor: floor.key, isActive: true }, { floor: fallback.key });
    }

    floor.isActive = false;
    await floor.save();
    res.json({ success: true, message: 'Floor deleted', fallbackFloor: fallback?.key });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};
