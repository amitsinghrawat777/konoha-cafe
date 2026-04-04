const InventoryItem = require('../models/InventoryItem');
const MenuItem = require('../models/MenuItem');
const Table = require('../models/Table');

exports.omniSearch = async (req, res) => {
  try {
    const q = (req.query.q || '').trim();

    if (!q) {
      return res.json([]);
    }

    const regex = { $regex: q, $options: 'i' };

    // Also search tables by name or number
    const numberQuery = !isNaN(q) ? { number: parseInt(q) } : null;
    const tableFilter = numberQuery
      ? { $or: [{ name: regex }, numberQuery] }
      : { name: regex };

    const [inventoryResults, menuResults, tableResults] = await Promise.all([
      InventoryItem.find({ name: regex }).limit(10).select('name category quantity unit'),
      MenuItem.find({ name: regex }).limit(10).select('name category price isAvailable'),
      Table.find(tableFilter).limit(10).select('name number capacity status floor section'),
    ]);

    const results = [
      ...tableResults.map((t) => ({
        id: t._id,
        type: 'table',
        name: t.name || `Table ${t.number}`,
        detail: `${t.status.charAt(0).toUpperCase() + t.status.slice(1)} · ${t.capacity} seats`,
        extra: { status: t.status, number: t.number },
      })),
      ...menuResults.map((item) => ({
        id: item._id,
        type: 'menu',
        name: item.name,
        detail: `₹${item.price} · ${item.category}${item.isAvailable ? '' : ' · Unavailable'}`,
      })),
      ...inventoryResults.map((item) => ({
        id: item._id,
        type: 'inventory',
        name: item.name,
        detail: `${item.quantity} ${item.unit} · ${item.category}`,
      })),
    ];

    res.json(results);
  } catch (err) {
    console.error('Omni-search error:', err.message);
    res.status(500).json({ message: 'Search failed' });
  }
};
