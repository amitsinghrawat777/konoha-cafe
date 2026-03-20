const express = require("express");
const router  = express.Router();
const crypto  = require("crypto");
const Razorpay = require("razorpay");
const Order   = require("../models/Order");
const { protect } = require("../middleware/auth");

const razorpay = new Razorpay({
  key_id:     process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// @route   POST /api/payments/create-order
router.post("/create-order", protect, async (req, res) => {
  try {
    const { amount, currency = "INR", receipt, orderId } = req.body;
    const options = {
      amount:   Math.round(amount * 100), // paise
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

// @route   POST /api/payments/verify
router.post("/verify", protect, async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = req.body;

    // Verify signature
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ success: false, message: "Payment verification failed" });
    }

    // Update the order - MARK AS PAID BUT NOT COMPLETED
    const order = await Order.findByIdAndUpdate(
      orderId,
      {
        paymentStatus: "paid",
        paymentMethod: "razorpay",
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
      },
      { new: true }
    ).populate('clientId', 'name');

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    // Create the Transaction record for our ledger
    const Transaction = require("../models/Transaction");
    const txn = await Transaction.create({
      orderId: order._id,
      orderNumber: order.orderNumber,
      clientId: order.clientId?._id || null,
      clientName: order.clientId?.name || 'Walk-in Guest',
      amount: order.total,
      method: 'razorpay',
      razorpayPaymentId: razorpay_payment_id,
      status: 'success',
    });

    // Emit socket event
    if (req.io) {
      req.io.emit("orderUpdated", order);
    }

    res.json({ 
      success: true, 
      message: "Payment verified and transaction recorded", 
      data: { order, transaction: txn } 
    });
  } catch (err) {
    console.error("Payment verify error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// @route   GET /api/payments/key
router.get("/key", protect, (_req, res) => {
  res.json({ success: true, key: process.env.RAZORPAY_KEY_ID });
});

module.exports = router;
