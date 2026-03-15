const Order = require('../models/Order');
const Booking = require('../models/Booking');
const Client = require('../models/Client');
const Table = require('../models/Table');
const MenuItem = require('../models/MenuItem');

exports.getDashboardStats = async (req, res) => {
  try {
    const today = new Date(); today.setHours(0,0,0,0);
    const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
    const thisWeekStart = new Date(today); thisWeekStart.setDate(today.getDate() - today.getDay());

    const [todayRevenue, todayOrders, todayBookings, totalClients, tableStats, topItems, weeklyRevenue] = await Promise.all([
      Order.aggregate([{ $match: { createdAt: { $gte: today, $lt: tomorrow }, status: 'completed' } }, { $group: { _id: null, total: { $sum: '$total' }, count: { $sum: 1 } } }]),
      Order.countDocuments({ createdAt: { $gte: today, $lt: tomorrow } }),
      Booking.countDocuments({ date: { $gte: today, $lt: tomorrow } }),
      Client.countDocuments(),
      Table.aggregate([{ $match: { isActive: true } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      MenuItem.find().sort('-totalOrders').limit(5).select('name category price totalOrders'),
      Order.aggregate([
        { $match: { createdAt: { $gte: thisWeekStart }, status: 'completed' } },
        { $group: { _id: { $dayOfWeek: '$createdAt' }, revenue: { $sum: '$total' }, orders: { $sum: 1 } } },
        { $sort: { '_id': 1 } }
      ]),
    ]);

    const revenueData = { total: todayRevenue[0]?.total || 0, orders: todayRevenue[0]?.count || 0 };
    const tableStatusMap = {};
    tableStats.forEach(t => { tableStatusMap[t._id] = t.count; });

    res.json({
      success: true,
      data: {
        todayRevenue: revenueData.total,
        todayOrders: todayOrders,
        todayBookings,
        totalClients,
        tableStats: tableStatusMap,
        topItems,
        weeklyRevenue,
      }
    });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.getRevenueChart = async (req, res) => {
  try {
    const { period = '7d' } = req.query;
    const days = period === '30d' ? 30 : period === '90d' ? 90 : 7;
    const startDate = new Date(); startDate.setDate(startDate.getDate() - days); startDate.setHours(0,0,0,0);
    const revenue = await Order.aggregate([
      { $match: { createdAt: { $gte: startDate }, status: 'completed' } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, revenue: { $sum: '$total' }, orders: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);
    res.json({ success: true, data: revenue });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};
