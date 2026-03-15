const Table = require('../models/Table');

exports.getTables = async (req, res) => {
  try {
    const tables = await Table.find({ isActive: true }).sort('number');
    res.json({ success: true, data: tables });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.createTable = async (req, res) => {
  try {
    const table = await Table.create(req.body);
    req.io.emit('tableUpdated', table);
    res.status(201).json({ success: true, data: table });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

exports.updateTable = async (req, res) => {
  try {
    const table = await Table.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!table) return res.status(404).json({ success: false, message: 'Table not found' });
    req.io.emit('tableUpdated', table);
    res.json({ success: true, data: table });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

exports.updateTableStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const table = await Table.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!table) return res.status(404).json({ success: false, message: 'Table not found' });
    req.io.emit('tableStatusChanged', { tableId: table._id, status: table.status, tableNumber: table.number });
    res.json({ success: true, data: table });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

exports.deleteTable = async (req, res) => {
  try {
    const table = await Table.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!table) return res.status(404).json({ success: false, message: 'Table not found' });
    res.json({ success: true, message: 'Table removed' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};
