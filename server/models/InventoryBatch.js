const mongoose = require('mongoose');

const inventoryBatchSchema = new mongoose.Schema({
  inventoryItemId: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem', required: true },
  batchNumber: { type: String, required: true },
  quantity: { type: Number, required: true, min: 0 },
  initialQuantity: { type: Number, required: true },
  expiryDate: { type: Date, required: true },
  receivedDate: { type: Date, default: Date.now },
  costPrice: { type: Number, required: true }, // Cost per unit for this batch
  supplier: { type: String, default: '' },
  status: { type: String, enum: ['active', 'depleted', 'expired'], default: 'active' },
}, { timestamps: true });

// Index for FEFO (First Expired First Out)
inventoryBatchSchema.index({ inventoryItemId: 1, expiryDate: 1, status: 1 });

module.exports = mongoose.model('InventoryBatch', inventoryBatchSchema);
