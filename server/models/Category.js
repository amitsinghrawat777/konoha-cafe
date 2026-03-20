const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: [true, 'Category name is required'], 
    unique: true, 
    trim: true 
  },
  printStation: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'PrintStation', 
    default: null 
  },
}, { timestamps: true });

module.exports = mongoose.model('Category', categorySchema);
