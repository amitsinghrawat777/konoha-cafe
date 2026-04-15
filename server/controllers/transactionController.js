const Transaction = require('../models/Transaction');
const Order = require('../models/Order');

// GET all transactions (most recent first)
exports.getTransactions = async (req, res) => {
  try {
    const { method, status, limit = 200 } = req.query;
    const query = {};
    if (method) query.method = method;
    if (status) query.status = status;

    const txns = await Transaction.find(query)
      .sort('-createdAt')
      .limit(parseInt(limit))
      .populate('orderId', 'orderNumber tableNumber total')
      .populate('clientId', 'name phone');

    res.json({ success: true, data: txns });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET single transaction
exports.getTransactionById = async (req, res) => {
  try {
    const txn = await Transaction.findById(req.params.id)
      .populate('orderId')
      .populate('clientId', 'name phone');
    if (!txn) return res.status(404).json({ success: false, message: 'Transaction not found' });
    res.json({ success: true, data: txn });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST – Create a manual transaction (Cash / UPI checkout)
// This also marks the order as paid (or partial-paid for extensions)
exports.createTransaction = async (req, res) => {
  try {
    const { orderId, method, referenceId, notes, amount, paymentType = 'full' } = req.body;

    const order = await Order.findById(orderId).populate('clientId', 'name');
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (order.paymentStatus === 'paid') {
      return res.status(400).json({ success: false, message: 'Order already paid' });
    }

    // Use the amount passed from the frontend; fall back to order.total
    const chargeAmount = amount != null ? parseFloat(amount) : order.total;

    // Create the Transaction record
    const txn = await Transaction.create({
      orderId: order._id,
      orderNumber: order.orderNumber,
      clientId: order.clientId?._id || null,
      clientName: order.clientId?.name || 'Walk-in Guest',
      amount: chargeAmount,
      method,
      referenceId: referenceId || '',
      notes: notes || '',
      status: 'success',
    });

    if (paymentType === 'partial') {
      // Extension flow: mark unpaid items as paid, track cumulative paidAmount
      order.items.forEach(item => { if (item.isPaid === false) item.isPaid = true; });
      order.paidAmount = order.total;  // Full total is now covered
      order.paymentStatus = 'paid';
      order.status = 'billed';
    } else {
      // Full payment
      order.items.forEach(item => { item.isPaid = true; });
      order.paidAmount = order.total;
      order.paymentStatus = 'paid';
      order.status = 'billed';
    }

    order.paymentMethod = method;
    await order.save();

    if (req.io) req.io.emit('orderUpdated', order.toJSON ? order.toJSON() : order);

    res.status(201).json({ success: true, data: txn });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// GET summary stats for dashboard
exports.getTransactionSummary = async (req, res) => {
  try {
    const today = new Date(); today.setHours(0,0,0,0);
    const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);

    const [totalRevenue, todayRevenue, methodBreakdown] = await Promise.all([
      Transaction.aggregate([{ $match: { status: 'success' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Transaction.aggregate([
        { $match: { status: 'success', createdAt: { $gte: today, $lt: tomorrow } } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Transaction.aggregate([
        { $match: { status: 'success' } },
        { $group: { _id: '$method', total: { $sum: '$amount' }, count: { $sum: 1 } } }
      ]),
    ]);

    res.json({
      success: true,
      data: {
        totalRevenue: totalRevenue[0]?.total || 0,
        todayRevenue: todayRevenue[0]?.total || 0,
        methodBreakdown,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
