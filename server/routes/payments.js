const express = require("express");
const router  = express.Router();
const crypto  = require("crypto");
const Razorpay = require("razorpay");
const Order   = require("../models/Order");
const Table   = require("../models/Table");
const Client  = require("../models/Client");
const { protect } = require("../middleware/auth");

const razorpay = new Razorpay({
  key_id:     process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// ─── Shared helper: mark unpaid items as paid, update paidAmount ──
async function markExtensionPaid(order) {
  order.items.forEach(item => {
    if (item.isPaid === false) {
      item.isPaid = true;
    }
  });
  order.paidAmount = order.total;
  order.paymentStatus = 'paid';
  order.status = 'billed';
}

async function handleTableFreeing(order, io) {
  if (order.paymentStatus === 'paid' || order.status === 'billed') {
    if (order.tableId) {
      await Table.findByIdAndUpdate(order.tableId, { status: 'free', currentOrderId: null });
      if (io) {
        io.emit('tableStatusChanged', { tableId: order.tableId, status: 'free' });
      }
    }
    // Also update client visits
    if (order.clientId) {
      await Client.findByIdAndUpdate(order.clientId, { $inc: { totalVisits: 1, totalSpent: order.total }, lastVisit: new Date() });
    }
  }
}

// ─── Public routes (customer-facing from Itadaki) ────────────────

// Get Razorpay key (public — needed by frontend checkout)
router.get("/key", (_req, res) => {
  res.json({ success: true, key: process.env.RAZORPAY_KEY_ID });
});

// Customer-initiated payment order
// Accepts optional `paymentType: 'partial'` to charge pendingAmount only
router.post("/customer-create-order", async (req, res) => {
  try {
    const { amount, currency = "INR", receipt, orderId, paymentType } = req.body;

    // If partial, verify amount matches actual pendingAmount (anti-double-charge guard)
    if (paymentType === 'partial' && orderId) {
      const order = await Order.findById(orderId);
      if (order) {
        const pending = parseFloat((order.total - (order.paidAmount || 0)).toFixed(2));
        if (Math.abs(pending - amount) > 1) { // 1 rupee tolerance
          return res.status(400).json({ success: false, message: 'Amount mismatch — extension already paid?' });
        }
      }
    }

    const options = {
      amount:   Math.round(amount * 100),
      currency,
      receipt:  receipt || `rcpt_${Date.now()}`,
      notes:    { orderId: orderId || "", source: "itadaki", paymentType: paymentType || "full" },
    };
    const razorpayOrder = await razorpay.orders.create(options);
    res.json({ success: true, data: razorpayOrder });
  } catch (err) {
    console.error("Razorpay customer create-order error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// Customer-initiated payment verify
// paymentType: 'full' (default) | 'partial'
router.post("/customer-verify", async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId, paymentType = 'full' } = req.body;

    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ success: false, message: "Payment verification failed" });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    // Anti-double-charge: if already fully paid, reject
    if (order.paymentStatus === 'paid') {
      return res.status(400).json({ success: false, message: "Order is already fully paid" });
    }

    const Transaction = require("../models/Transaction");
    const pendingAmount = parseFloat((order.total - (order.paidAmount || 0)).toFixed(2));

    if (paymentType === 'partial') {
      // Mark only the currently unpaid (extension) items as paid
      await markExtensionPaid(order);
    } else {
      // Full payment — mark all items paid
      order.items.forEach(item => { item.isPaid = true; });
      order.paidAmount = order.total;
      order.paymentStatus = 'paid';
    }

    order.paymentMethod = 'razorpay';
    order.razorpayOrderId = razorpay_order_id;
    order.razorpayPaymentId = razorpay_payment_id;
    await order.save();

    await handleTableFreeing(order, req.io);

    await Transaction.create({
      orderId: order._id,
      orderNumber: order.orderNumber,
      clientId: order.clientId?._id || null,
      clientName: order.clientId?.name || 'Walk-in Guest',
      amount: pendingAmount > 0 ? pendingAmount : order.total,
      method: 'razorpay',
      razorpayPaymentId: razorpay_payment_id,
      status: 'success',
    });

    if (req.io) {
      req.io.emit("orderUpdated", order.toJSON());
    }

    res.json({ success: true, message: "Payment verified", data: { order: order.toJSON() } });
  } catch (err) {
    console.error("Customer payment verify error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// Mark extension items as paid (for cash/UPI payments from counter app)
router.post("/mark-extension-paid", async (req, res) => {
  try {
    const { orderId } = req.body;
    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });
    if (order.paymentStatus !== 'partial') {
      return res.status(400).json({ success: false, message: "Order is not in partial state" });
    }
    await markExtensionPaid(order);
    await order.save();
    
    await handleTableFreeing(order, req.io);

    if (req.io) req.io.emit("orderUpdated", order.toJSON());
    res.json({ success: true, data: order.toJSON() });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── Protected routes (staff dashboard) ──────────────────────────

router.use(protect);

router.post("/create-order", async (req, res) => {
  try {
    const { amount, currency = "INR", receipt, orderId } = req.body;
    const options = {
      amount:   Math.round(amount * 100),
      currency,
      receipt:  receipt || `rcpt_${Date.now()}`,
      notes:    { orderId: orderId || "" },
    };
    const razorpayOrder = await razorpay.orders.create(options);
    res.json({ success: true, data: razorpayOrder });
  } catch (err) {
    console.error("Razorpay create-order error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post("/verify", async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId, paymentType = 'full' } = req.body;

    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ success: false, message: "Payment verification failed" });
    }

    const order = await Order.findById(orderId).populate('clientId', 'name');
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    if (order.paymentStatus === 'paid') {
      return res.status(400).json({ success: false, message: "Order is already fully paid" });
    }

    const pendingAmount = parseFloat((order.total - (order.paidAmount || 0)).toFixed(2));

    if (paymentType === 'partial') {
      await markExtensionPaid(order);
    } else {
      order.items.forEach(item => { item.isPaid = true; });
      order.paidAmount = order.total;
      order.paymentStatus = 'paid';
      order.status = 'billed';
    }

    order.paymentMethod = 'razorpay';
    order.razorpayOrderId = razorpay_order_id;
    order.razorpayPaymentId = razorpay_payment_id;
    await order.save();

    await handleTableFreeing(order, req.io);

    const Transaction = require("../models/Transaction");
    const txn = await Transaction.create({
      orderId: order._id,
      orderNumber: order.orderNumber,
      clientId: order.clientId?._id || null,
      clientName: order.clientId?.name || 'Walk-in Guest',
      amount: pendingAmount > 0 ? pendingAmount : order.total,
      method: 'razorpay',
      razorpayPaymentId: razorpay_payment_id,
      status: 'success',
    });

    if (req.io) {
      req.io.emit("orderUpdated", order.toJSON());
    }

    res.json({ 
      success: true, 
      message: "Payment verified and transaction recorded", 
      data: { order: order.toJSON(), transaction: txn } 
    });
  } catch (err) {
    console.error("Payment verify error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
