const mongoose = require('mongoose');

const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 }
});
const Counter = mongoose.models.Counter || mongoose.model('Counter', counterSchema);

const orderItemSchema = new mongoose.Schema({
  menuItemId: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', required: false },
  inventoryItemId: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem', required: false },
  name: { type: String, required: true },
  price: { type: Number, required: true },
  quantity: { type: Number, required: true, min: 1 },
  notes: { type: String, default: '' },
  status: { type: String, enum: ['pending', 'preparing', 'ready', 'served'], default: 'pending' },
});

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, unique: true },
  orderType: { type: String, enum: ['dine-in', 'takeaway'], default: 'dine-in' },
  tableId: { type: mongoose.Schema.Types.ObjectId, ref: 'Table', required: function() { return this.orderType === 'dine-in'; } },
  tableNumber: { type: Number, required: function() { return this.orderType === 'dine-in'; } },
  bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null },
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', default: null },
  items: [orderItemSchema],
  subtotal: { type: Number, default: 0 },
  tax: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  appliedDiscount: { type: mongoose.Schema.Types.ObjectId, ref: 'Discount', default: null },
  total: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['placed', 'accepted', 'preparing', 'ready', 'served', 'billed', 'cancelled'],
    default: 'placed',
  },
  statusTimestamps: {
    placedAt: { type: Date, default: Date.now },
    acceptedAt: { type: Date },
    preparingAt: { type: Date },
    readyAt: { type: Date },
    servedAt: { type: Date },
    billedAt: { type: Date },
    cancelledAt: { type: Date },
  },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'refunded', 'partial'], default: 'pending' },
  paymentMethod: { type: String, enum: ['cash', 'card', 'upi', 'razorpay'], default: 'cash' },
  razorpayOrderId: { type: String, default: '' },
  razorpayPaymentId: { type: String, default: '' },
  notes: { type: String, default: '' },
  servedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', default: null },
  cancellationReason: { type: mongoose.Schema.Types.ObjectId, ref: 'CancellationRemark', default: null },
}, { timestamps: true });

orderSchema.pre('save', async function (next) {
  if (this.isNew && !this.orderNumber) {
    let counter = await Counter.findById('orderId');
    if (!counter) {
      // Find the highest existing order
      const orders = await mongoose.model('Order').find({}, 'orderNumber').exec();
      let maxNum = 0;
      orders.forEach(o => {
        if (o.orderNumber) {
          const match = o.orderNumber.match(/\d+$/);
          if (match) {
            const num = parseInt(match[0], 10);
            if (num > maxNum) maxNum = num;
          }
        }
      });
      // Initialize the Counter lazily safely
      try {
        await Counter.create({ _id: 'orderId', seq: maxNum });
      } catch (e) {
        // If it was created concurrently between find and create, ignore error
      }
    }

    const updatedCounter = await Counter.findByIdAndUpdate(
      { _id: 'orderId' },
      { $inc: { seq: 1 } },
      { new: true, upsert: true }
    );
    this.orderNumber = `ORD-${String(updatedCounter.seq).padStart(4, '0')}`;
  }
  next();
});

module.exports = mongoose.model('Order', orderSchema);
