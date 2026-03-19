const mongoose = require('mongoose');

const inventoryLogSchema = new mongoose.Schema({
  inventoryItemId: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem', required: true },
  itemName: { type: String, required: true },
  action: { 
    type: String, 
    enum: ['create', 'update', 'delete', 'restock', 'usage', 'correction'], 
    required: true 
  },
  quantityChange: { type: Number, required: true }, // Positive for add, negative for remove
  previousQuantity: { type: Number, required: true },
  newQuantity: { type: Number, required: true },
  reason: { type: String, default: '' },
  performedBy: { type: String, default: 'System' }, // Could be User ID in future
}, { timestamps: { createdAt: true, updatedAt: false } });

module.exports = mongoose.model('InventoryLog', inventoryLogSchema);
