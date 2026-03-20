const Discount = require('../models/Discount');

// Get all discounts
exports.getAllDiscounts = async (req, res) => {
  try {
    const discounts = await Discount.find().sort({ createdAt: -1 });
    res.status(200).json(discounts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create a new discount
exports.createDiscount = async (req, res) => {
  try {
    const { name, code } = req.body;

    // Check if code already exists if provided
    if (code) {
      const existing = await Discount.findOne({ code });
      if (existing) {
        return res.status(409).json({ message: 'Discount code already exists' });
      }
    }

    const newDiscount = new Discount(req.body);
    const savedDiscount = await newDiscount.save();
    res.status(201).json(savedDiscount);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Update a discount
exports.updateDiscount = async (req, res) => {
  try {
    const { code } = req.body;

    // Check if code already exists (excluding current)
    if (code) {
      const existing = await Discount.findOne({
        _id: { $ne: req.params.id },
        code
      });
      if (existing) {
        return res.status(409).json({ message: 'Discount code already exists' });
      }
    }

    const updatedDiscount = await Discount.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!updatedDiscount) {
      return res.status(404).json({ message: 'Discount not found' });
    }

    res.status(200).json(updatedDiscount);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Delete a discount
exports.deleteDiscount = async (req, res) => {
  try {
    const deletedDiscount = await Discount.findByIdAndDelete(req.params.id);
    if (!deletedDiscount) {
      return res.status(404).json({ message: 'Discount not found' });
    }
    res.status(200).json({ message: 'Discount deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
