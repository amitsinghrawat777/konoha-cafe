const mongoose = require('mongoose');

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
    enum: ['active', 'preparing', 'served', 'bill-requested', 'completed', 'cancelled'],
    default: 'active',
  },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'refunded'], default: 'pending' },
  paymentMethod: { type: String, enum: ['cash', 'card', 'upi', 'razorpay'], default: 'cash' },
  razorpayOrderId: { type: String, default: '' },
  razorpayPaymentId: { type: String, default: '' },
  notes: { type: String, default: '' },
  servedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', default: null },
  cancellationReason: { type: mongoose.Schema.Types.ObjectId, ref: 'CancellationRemark', default: null },
}, { timestamps: true });

orderSchema.pre('save', async function (next) {
  if (this.isNew && !this.orderNumber) {
    const count = await mongoose.model('Order').countDocuments();
    this.orderNumber = `ORD-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

module.exports = mongoose.model('Order', orderSchema);
