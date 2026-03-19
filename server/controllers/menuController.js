const MenuItem = require('../models/MenuItem');
const fs = require('fs');
const path = require('path');
const { uploadToImgbb } = require('../utils/imgbb');

exports.getMenuItems = async (req, res) => {
  try {
    const { category, available } = req.query;
    const query = {};
    if (category) query.category = category;
    if (available !== undefined) query.isAvailable = available === 'true';
    const items = await MenuItem.find(query).sort('category name');
    res.json({ success: true, data: items });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.createMenuItem = async (req, res) => {
  try {
    const data = { ...req.body };
    // Parse tags array if it was sent as a string via FormData
    if (typeof data.tags === 'string') {
      try { data.tags = JSON.parse(data.tags); } catch (e) { data.tags = data.tags.split(',').map(t => t.trim()).filter(Boolean); }
    }
    // Handle image
    if (req.file) {
      data.image = await uploadToImgbb(req.file.buffer);
    }
    
    // Explicitly convert boolean fields that come as strings from FormData
    ['isAvailable', 'isVeg', 'isSpicy', 'isFeatured'].forEach(field => {
      if (data[field] === 'true') data[field] = true;
      if (data[field] === 'false') data[field] = false;
    });

    const item = await MenuItem.create(data);
    res.status(201).json({ success: true, data: item });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

exports.updateMenuItem = async (req, res) => {
  try {
    const oldItem = await MenuItem.findById(req.params.id);
    if (!oldItem) return res.status(404).json({ success: false, message: 'Item not found' });

    const data = { ...req.body };
    
    // Parse tags
    if (typeof data.tags === 'string') {
      try { data.tags = JSON.parse(data.tags); } catch (e) { data.tags = data.tags.split(',').map(t => t.trim()).filter(Boolean); }
    }
    
    // Explicitly convert boolean fields
    ['isAvailable', 'isVeg', 'isSpicy', 'isFeatured'].forEach(field => {
      if (data[field] === 'true') data[field] = true;
      if (data[field] === 'false') data[field] = false;
    });

    if (req.file) {
      data.image = await uploadToImgbb(req.file.buffer);
    }

    const item = await MenuItem.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
    res.json({ success: true, data: item });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

exports.deleteMenuItem = async (req, res) => {
  try {
    const item = await MenuItem.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Item not found' });
    
    await item.deleteOne();
    res.json({ success: true, message: 'Item deleted' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.toggleAvailability = async (req, res) => {
  try {
    const item = await MenuItem.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Item not found' });
    item.isAvailable = !item.isAvailable;
    await item.save();
    res.json({ success: true, data: item });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};
