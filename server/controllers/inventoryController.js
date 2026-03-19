const InventoryItem = require('../models/InventoryItem');
const InventoryLog = require('../models/InventoryLog');
const fs = require('fs');
const path = require('path');
const { uploadToImgbb } = require('../utils/imgbb');

// Get all inventory items
exports.getAllItems = async (req, res) => {
  try {
    const items = await InventoryItem.find().sort({ name: 1 });
    res.status(200).json(items);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create a new inventory item
exports.createItem = async (req, res) => {
  try {
    const data = { ...req.body };
    if (req.file) {
      data.image = await uploadToImgbb(req.file.buffer);
    }
    const newItem = new InventoryItem(data);
    const savedItem = await newItem.save();
    
    // Log creation
    await InventoryLog.create({
      inventoryItemId: savedItem._id,
      itemName: savedItem.name,
      action: 'create',
      quantityChange: savedItem.quantity,
      previousQuantity: 0,
      newQuantity: savedItem.quantity,
      reason: 'Initial Stock'
    });

    res.status(201).json(savedItem);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Update an inventory item
exports.updateItem = async (req, res) => {
  try {
    const oldItem = await InventoryItem.findById(req.params.id);
    if (!oldItem) return res.status(404).json({ message: 'Item not found' });

    const data = { ...req.body };
    if (req.file) {
      data.image = await uploadToImgbb(req.file.buffer);
    }

    const updatedItem = await InventoryItem.findByIdAndUpdate(
      req.params.id,
      data,
      { new: true, runValidators: true }
    );
    
    // Log changes if quantity changed
    if (updatedItem.quantity !== oldItem.quantity) {
      const change = updatedItem.quantity - oldItem.quantity;
      await InventoryLog.create({
        inventoryItemId: updatedItem._id,
        itemName: updatedItem.name,
        action: change > 0 ? 'restock' : 'usage',
        quantityChange: change,
        previousQuantity: oldItem.quantity,
        newQuantity: updatedItem.quantity,
        reason: 'Stock Updated'
      });
    }

    res.status(200).json(updatedItem);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Delete an inventory item
exports.deleteItem = async (req, res) => {
  try {
    const deletedItem = await InventoryItem.findByIdAndDelete(req.params.id);
    if (!deletedItem) return res.status(404).json({ message: 'Item not found' });

    // ImgBB images are hosted externally, so no local file is deleted here

    // Log deletion
    await InventoryLog.create({
        inventoryItemId: deletedItem._id,
        itemName: deletedItem.name,
        action: 'delete',
        quantityChange: -deletedItem.quantity,
        previousQuantity: deletedItem.quantity,
        newQuantity: 0,
        reason: 'Item Deleted'
    });

    res.status(200).json({ message: 'Item deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get all logs globally
exports.getAllLogs = async (req, res) => {
  try {
    const logs = await InventoryLog.find()
      .sort({ createdAt: -1 })
      .limit(200);
    res.status(200).json(logs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get logs for an item
exports.getItemLogs = async (req, res) => {
  try {
    const logs = await InventoryLog.find({ inventoryItemId: req.params.id })
      .sort({ createdAt: -1 })
      .limit(50);
    res.status(200).json(logs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Adjust stock (add/remove quantity)
exports.adjustStock = async (req, res) => {
  const { quantity, type, reason } = req.body; // type: 'add' or 'remove'
  try {
    const item = await InventoryItem.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Item not found' });

    const previousQuantity = item.quantity;
    let newQuantity;

    if (type === 'add') {
      newQuantity = item.quantity + Number(quantity);
      item.lastRestocked = Date.now();
    } else if (type === 'remove') {
      if (item.quantity < quantity) {
        return res.status(400).json({ message: 'Insufficient stock' });
      }
      newQuantity = item.quantity - Number(quantity);
    } else {
        return res.status(400).json({ message: 'Invalid adjustment type' });
    }

    item.quantity = newQuantity;
    const updatedItem = await item.save();

    // Log adjustment
    await InventoryLog.create({
      inventoryItemId: item._id,
      itemName: item.name,
      action: type === 'add' ? 'restock' : 'usage',
      quantityChange: type === 'add' ? Number(quantity) : -Number(quantity),
      previousQuantity: previousQuantity,
      newQuantity: newQuantity,
      reason: reason || (type === 'add' ? 'Manual Restock' : 'Manual Usage')
    });

    res.status(200).json(updatedItem);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};
