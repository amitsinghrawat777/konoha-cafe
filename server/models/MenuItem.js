const mongoose = require('mongoose');

const menuItemSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Name is required'] },
  description: { type: String, default: '' },
  price: { type: Number, required: [true, 'Price is required'], min: 0 },
  category: {
    type: String,
    required: true,
    enum: ['starters', 'mains', 'desserts', 'beverages', 'specials', 'anime-special'],
  },
  image: { type: String, default: '' },
  isAvailable: { type: Boolean, default: true },
  isVeg: { type: Boolean, default: false },
  preparationTime: { type: Number, default: 15 }, // minutes
  tags: [{ type: String }],
  rating: { type: Number, default: 0 },
  totalOrders: { type: Number, default: 0 },
  spiceLevel: { type: Number, min: 0, max: 3, default: 0 }, // 0=none, 1=mild, 2=medium, 3=hot
}, { timestamps: true });

module.exports = mongoose.model('MenuItem', menuItemSchema);
