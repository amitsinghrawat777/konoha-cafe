const mongoose = require('mongoose');
const Order = require('../server/models/Order');
require('dotenv').config({ path: '../server/.env' });

async function check() {
  await mongoose.connect(process.env.MONGO_URI);
  const orders = await Order.find().sort('-createdAt').limit(5);
  console.log(orders.map(o => ({
    id: o._id,
    date: o.createdAt,
    total: o.total,
    method: o.paymentMethod,
    status: o.status
  })));
  process.exit(0);
}
check();
