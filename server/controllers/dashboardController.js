const Order = require('../models/Order');
const Booking = require('../models/Booking');
const Client = require('../models/Client');
const Table = require('../models/Table');
const MenuItem = require('../models/MenuItem');
const Transaction = require('../models/Transaction');

exports.getDashboardStats = async (req, res) => {
  try {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
    const thisWeekStart = new Date(today); thisWeekStart.setDate(today.getDate() - today.getDay());

    const [
      todayRevenue,
      todayOrders,
      todayBookings,
      totalClients,
      tableStats,
      topItems,
      weeklyTransactions,
      // Fallback: order-based weekly collection if no transactions exist
      weeklyOrderCollection,
    ] = await Promise.all([
      Order.aggregate([
        { $match: { createdAt: { $gte: today, $lt: tomorrow }, status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$total' }, count: { $sum: 1 } } },
      ]),
      Order.countDocuments({ createdAt: { $gte: today, $lt: tomorrow } }),
      Booking.countDocuments({ date: { $gte: today, $lt: tomorrow } }),
      Client.countDocuments(),
      Table.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      MenuItem.find().sort('-totalOrders').limit(5).select('name category price totalOrders'),
      // Primary: real payment data from Transaction collection
      Transaction.aggregate([
        { $match: { createdAt: { $gte: thisWeekStart }, status: 'success' } },
        {
          $group: {
            _id: { day: { $dayOfWeek: '$createdAt' }, method: '$method' },
            total: { $sum: '$amount' },
          },
        },
        { $sort: { '_id.day': 1 } },
      ]),
      // Fallback: completed orders grouped by weekday + paymentMethod
      Order.aggregate([
        { $match: { createdAt: { $gte: thisWeekStart }, status: 'completed' } },
        {
          $group: {
            _id: { day: { $dayOfWeek: '$createdAt' }, method: '$paymentMethod' },
            total: { $sum: '$total' },
          },
        },
        { $sort: { '_id.day': 1 } },
      ]),
    ]);

    const revenueData = { total: todayRevenue[0]?.total || 0, orders: todayRevenue[0]?.count || 0 };
    const avgBill = revenueData.orders > 0 ? Math.round(revenueData.total / revenueData.orders) : 0;

    const tableStatusMap = {};
    tableStats.forEach(t => { tableStatusMap[t._id] = t.count; });

    // Use Transaction data if available, otherwise fall back to Order paymentMethod
    const sourceData = weeklyTransactions.length > 0 ? weeklyTransactions : weeklyOrderCollection;

    // Build weekly collection: MongoDB $dayOfWeek 1=Sun … 7=Sat
    const dayMap = {};
    sourceData.forEach(({ _id, total }) => {
      if (!dayMap[_id.day]) dayMap[_id.day] = { cash: 0, card: 0, upi: 0, online: 0 };
      const method = _id.method === 'razorpay' ? 'online' : (_id.method || 'cash');
      if (dayMap[_id.day][method] !== undefined) {
        dayMap[_id.day][method] += Math.round(total);
      }
    });

    // Fill all 7 days (1=Sun … 7=Sat)
    const weeklyCollection = Array.from({ length: 7 }, (_, i) => ({
      dayIndex: i + 1,
      cash:   (dayMap[i + 1]?.cash)   ?? 0,
      card:   (dayMap[i + 1]?.card)   ?? 0,
      upi:    (dayMap[i + 1]?.upi)    ?? 0,
      online: (dayMap[i + 1]?.online) ?? 0,
    }));

    res.json({
      success: true,
      data: {
        todayRevenue: revenueData.total,
        todayOrders,
        todayBookings,
        totalClients,
        avgBill,
        tableStats: tableStatusMap,
        topItems,
        weeklyCollection,
      },
    });
  } catch (err) {
    console.error('[dashboard/stats]', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getRevenueChart = async (req, res) => {
  try {
    const { period = '7d' } = req.query;
    const days = period === '30d' ? 30 : period === '90d' ? 90 : 7;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);
    const revenue = await Order.aggregate([
      { $match: { createdAt: { $gte: startDate }, status: 'completed' } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$total' },
          orders:  { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);
    res.json({ success: true, data: revenue });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
