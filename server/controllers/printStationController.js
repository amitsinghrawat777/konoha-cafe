const PrintStation = require('../models/PrintStation');

// Get all print stations
exports.getAllPrintStations = async (req, res) => {
  try {
    const stations = await PrintStation.find().sort({ createdAt: -1 });
    res.status(200).json(stations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create a new print station
exports.createPrintStation = async (req, res) => {
  try {
    const { name, type, interface: iface, status, paperWidth } = req.body;
    
    // Check if name already exists
    const existing = await PrintStation.findOne({ name: { $regex: new RegExp(`^${name}$`, 'i') } });
    if (existing) {
      return res.status(409).json({ message: 'Print station with this name already exists' });
    }

    const newStation = new PrintStation({
      name,
      type,
      interface: iface,
      status,
      paperWidth
    });

    const savedStation = await newStation.save();
    res.status(201).json(savedStation);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Update a print station
exports.updatePrintStation = async (req, res) => {
  try {
    const { name } = req.body;
    
    // Check if name already exists (excluding current)
    if (name) {
      const existing = await PrintStation.findOne({
        _id: { $ne: req.params.id },
        name: { $regex: new RegExp(`^${name}$`, 'i') }
      });
      if (existing) {
        return res.status(409).json({ message: 'Print station with this name already exists' });
      }
    }

    const updatedStation = await PrintStation.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!updatedStation) {
      return res.status(404).json({ message: 'Print station not found' });
    }

    res.status(200).json(updatedStation);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Delete a print station
exports.deletePrintStation = async (req, res) => {
  try {
    const deletedStation = await PrintStation.findByIdAndDelete(req.params.id);
    if (!deletedStation) {
      return res.status(404).json({ message: 'Print station not found' });
    }
    res.status(200).json({ message: 'Print station deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
