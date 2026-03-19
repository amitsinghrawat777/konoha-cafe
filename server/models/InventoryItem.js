const mongoose = require('mongoose');

const inventoryItemSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Name is required'], unique: true },
  category: { type: String, default: 'General' }, // e.g., Dairy, Produce, Spices
  image: { type: String, default: '' }, // path to uploaded image
  quantity: { type: Number, required: [true, 'Quantity is required'], min: 0 },
  unit: { type: String, required: [true, 'Unit is required'] }, // e.g., kg, L, pcs
  minStock: { type: Number, default: 0 }, // Low stock alert threshold
  price: { type: Number, default: 0 }, // Cost per unit
  supplier: { type: String, default: '' },
  type: { 
    type: String, 
    enum: ['perishable', 'non-perishable'], 
    default: 'non-perishable' 
  },
  storageZone: { 
    type: String, 
    enum: ['Kitchen', 'Bar', 'Store Room', 'Cold Storage', 'Display'], 
    default: 'Store Room' 
  },
  foodType: {
    type: String,
    enum: ['veg', 'non-veg', 'n/a'],
    default: 'n/a'
  },
  lastRestocked: { type: Date, default: Date.now },
}, { timestamps: true });

module.exports = mongoose.model('InventoryItem', inventoryItemSchema);
