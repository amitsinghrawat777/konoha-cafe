const CancellationRemark = require('../models/CancellationRemark');

// Get all remarks
exports.getAllRemarks = async (req, res) => {
  try {
    const remarks = await CancellationRemark.find().sort({ createdAt: -1 });
    res.status(200).json(remarks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create a new remark
exports.createRemark = async (req, res) => {
  try {
    const { reason } = req.body;

    const existing = await CancellationRemark.findOne({ 
      reason: { $regex: new RegExp(`^${reason}$`, 'i') } 
    });
    
    if (existing) {
      return res.status(409).json({ message: 'This cancellation reason already exists' });
    }

    const newRemark = new CancellationRemark(req.body);
    const savedRemark = await newRemark.save();
    res.status(201).json(savedRemark);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Update a remark
exports.updateRemark = async (req, res) => {
  try {
    const { reason } = req.body;

    if (reason) {
      const existing = await CancellationRemark.findOne({
        _id: { $ne: req.params.id },
        reason: { $regex: new RegExp(`^${reason}$`, 'i') }
      });
      
      if (existing) {
        return res.status(409).json({ message: 'This cancellation reason already exists' });
      }
    }

    const updatedRemark = await CancellationRemark.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!updatedRemark) {
      return res.status(404).json({ message: 'Remark not found' });
    }

    res.status(200).json(updatedRemark);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Delete a remark
exports.deleteRemark = async (req, res) => {
  try {
    const deletedRemark = await CancellationRemark.findByIdAndDelete(req.params.id);
    if (!deletedRemark) {
      return res.status(404).json({ message: 'Remark not found' });
    }
    res.status(200).json({ message: 'Remark deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
