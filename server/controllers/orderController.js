const Order = require('../models/Order');
const Table = require('../models/Table');
const MenuItem = require('../models/MenuItem');
const Client = require('../models/Client');

exports.getOrders = async (req, res) => {
  try {
    const { status, tableId, date, limit } = req.query;
    const query = {};
    if (status) query.status = status;
    if (tableId) query.tableId = tableId;
    if (date) {
      const start = new Date(date); start.setHours(0,0,0,0);
      const end = new Date(date); end.setHours(23,59,59,999);
      query.createdAt = { $gte: start, $lte: end };
    }
    let q = Order.find(query)
      .populate('tableId', 'number name')
      .populate('clientId', 'name phone')
      .sort('-createdAt');
    if (limit) q = q.limit(parseInt(limit));
    const orders = await q;
    res.json({ success: true, data: orders });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.createOrder = async (req, res) => {
  try {
    const { tableId, tableNumber, items, clientId, bookingId, notes } = req.body;
    let subtotal = 0;
    const orderItems = items.map(item => {
      subtotal += item.price * item.quantity;
      return item;
    });
    const tax = parseFloat((subtotal * 0.05).toFixed(2));
    const total = parseFloat((subtotal + tax).toFixed(2));
    const order = await Order.create({ tableId, tableNumber, items: orderItems, clientId, bookingId, notes, subtotal, tax, total });
    await Table.findByIdAndUpdate(tableId, { status: 'occupied', currentOrderId: order._id });
    await MenuItem.updateMany({ _id: { $in: items.map(i => i.menuItemId) } }, { $inc: { totalOrders: 1 } });
    req.io.emit('orderCreated', order);
    req.io.emit('tableStatusChanged', { tableId, status: 'occupied' });
    res.status(201).json({ success: true, data: order });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

exports.updateOrder = async (req, res) => {
  try {
    const order = await Order.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (order.status === 'completed' && order.paymentStatus === 'paid') {
      await Table.findByIdAndUpdate(order.tableId, { status: 'free', currentOrderId: null });
      if (order.clientId) {
        await Client.findByIdAndUpdate(order.clientId, { $inc: { totalVisits: 1, totalSpent: order.total }, lastVisit: new Date() });
      }
      req.io.emit('tableStatusChanged', { tableId: order.tableId, status: 'free' });
    }
    req.io.emit('orderUpdated', order);
    res.json({ success: true, data: order });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

exports.addItemsToOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    const { items } = req.body;
    items.forEach(item => { order.items.push(item); order.subtotal += item.price * item.quantity; });
    order.tax = parseFloat((order.subtotal * 0.05).toFixed(2));
    order.total = parseFloat((order.subtotal + order.tax - order.discount).toFixed(2));
    await order.save();
    req.io.emit('orderUpdated', order);
    res.json({ success: true, data: order });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

exports.getOrderStats = async (req, res) => {
  try {
    const today = new Date(); today.setHours(0,0,0,0);
    const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);
    const stats = await Order.aggregate([
      { $match: { createdAt: { $gte: today, $lt: tomorrow }, status: 'completed' } },
      { $group: { _id: null, totalRevenue: { $sum: '$total' }, totalOrders: { $sum: 1 }, avgOrderValue: { $avg: '$total' } } }
    ]);
    res.json({ success: true, data: stats[0] || { totalRevenue: 0, totalOrders: 0, avgOrderValue: 0 } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};
