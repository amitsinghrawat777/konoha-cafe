const mongoose = require('mongoose');

const zoneSchema = new mongoose.Schema({
  key:   { type: String, required: true },
  label: { type: String, required: true },
  x:     { type: Number, default: 16 },
  y:     { type: Number, default: 16 },
  w:     { type: Number, default: 200 },
  h:     { type: Number, default: 140 },
  color: { type: String, default: '#f0fdf4' },
}, { _id: false });

const fixtureSchema = new mongoose.Schema({
  id:       { type: String, required: true },
  type:     { type: String, required: true },
  x:        { type: Number, default: 100 },
  y:        { type: Number, default: 100 },
  w:        { type: Number, default: 40 },
  h:        { type: Number, default: 40 },
  rotation: { type: Number, default: 0 },
  label:    { type: String, default: '' },
}, { _id: false });

const floorSchema = new mongoose.Schema({
  name:     { type: String, required: true },
  key:      { type: String, required: true, unique: true },
  order:    { type: Number, default: 0 },
  zones:    { type: [zoneSchema], default: [] },
  fixtures: { type: [fixtureSchema], default: [] },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('Floor', floorSchema);
