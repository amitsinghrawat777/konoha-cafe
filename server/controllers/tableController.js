const Table = require('../models/Table');
const Order = require('../models/Order');

const ACTIVE_ORDER_STATUS_FILTER = { $nin: ['billed', 'cancelled', 'completed'] };

async function hasActiveOrderForTable(tableId) {
  const activeOrder = await Order.findOne({ tableId, status: ACTIVE_ORDER_STATUS_FILTER }).select('_id');
  return !!activeOrder;
}

async function validateTableStatusChange(tableId, status) {
  if (!status || (status !== 'free' && status !== 'occupied')) return { ok: true };

  const hasActiveOrder = await hasActiveOrderForTable(tableId);

  if (status === 'free' && hasActiveOrder) {
    return { ok: false, message: 'Cannot mark table as free while there is an active order.' };
  }

  if (status === 'occupied' && !hasActiveOrder) {
    return { ok: false, message: 'Cannot mark table as occupied without an active order.' };
  }

  return { ok: true };
}

exports.getTables = async (req, res) => {
  try {
    const filter = { isActive: true };
    if (req.query.floor) filter.floor = req.query.floor;
    const tables = await Table.find(filter).sort('number');
    res.json({ success: true, data: tables });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.createTable = async (req, res) => {
  try {
    // Auto-assign next available number if not provided or conflicts
    if (!req.body.number) {
      const last = await Table.findOne().sort('-number');
      req.body.number = (last?.number || 0) + 1;
    }
    const table = await Table.create(req.body);
    req.io.emit('tableUpdated', table);
    res.status(201).json({ success: true, data: table });
  } catch (err) {
    // Handle duplicate number — auto-increment and retry once
    if (err.code === 11000 && err.keyPattern?.number) {
      try {
        const last = await Table.findOne().sort('-number');
        req.body.number = (last?.number || 0) + 1;
        const table = await Table.create(req.body);
        req.io.emit('tableUpdated', table);
        return res.status(201).json({ success: true, data: table });
      } catch (retryErr) { return res.status(400).json({ success: false, message: retryErr.message }); }
    }
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.updateTable = async (req, res) => {
  try {
    // Remove immutable/server-managed fields from body to avoid conflicts
    const { _id, __v, createdAt, updatedAt, ...updateData } = req.body;

    const statusCheck = await validateTableStatusChange(req.params.id, updateData.status);
    if (!statusCheck.ok) {
      return res.status(400).json({ success: false, message: statusCheck.message });
    }

    const table = await Table.findByIdAndUpdate(req.params.id, updateData, { new: true, runValidators: true });
    if (!table) return res.status(404).json({ success: false, message: 'Table not found' });
    req.io.emit('tableUpdated', table);
    res.json({ success: true, data: table });
  } catch (err) {
    // If duplicate number conflict, skip the number change and retry
    if (err.code === 11000 && err.keyPattern?.number) {
      try {
        const { number, _id, __v, createdAt, updatedAt, ...rest } = req.body;

        const statusCheck = await validateTableStatusChange(req.params.id, rest.status);
        if (!statusCheck.ok) {
          return res.status(400).json({ success: false, message: statusCheck.message });
        }

        const table = await Table.findByIdAndUpdate(req.params.id, rest, { new: true, runValidators: true });
        if (!table) return res.status(404).json({ success: false, message: 'Table not found' });
        req.io.emit('tableUpdated', table);
        return res.json({ success: true, data: table });
      } catch (retryErr) { return res.status(400).json({ success: false, message: retryErr.message }); }
    }
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.updateTableStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const statusCheck = await validateTableStatusChange(req.params.id, status);
    if (!statusCheck.ok) {
      return res.status(400).json({ success: false, message: statusCheck.message });
    }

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
