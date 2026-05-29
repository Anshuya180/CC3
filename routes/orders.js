const express = require("express");
const Order   = require("../models/Order");
const { protect } = require("../middleware/auth");

const router = express.Router();

// All order routes require a logged-in user
router.use(protect);

// ─── POST /api/orders ─────────────────────────────────────────────────────────
// Place a new order.
// Body: { items: [{id, name, price, qty}], instructions?: string }
router.post("/", async (req, res) => {
  try {
    const { items, instructions } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ success: false, message: "Order must have at least one item" });
    }

    // Recalculate totals server-side (never trust client totals)
    const subtotal   = items.reduce((sum, i) => sum + i.price * i.qty, 0);
    const tax        = Math.round(subtotal * 0.05);
    const prepCharge = 10;
    const total      = subtotal + tax + prepCharge;

    // Estimated ready time = 20 minutes from now
    const readyAt = new Date(Date.now() + 20 * 60 * 1000);

    const order = await Order.create({
      user: req.user._id,
      items,
      subtotal,
      tax,
      prepCharge,
      total,
      instructions: instructions || "",
      readyAt,
    });

    res.status(201).json({
      success: true,
      data: {
        orderId:   order.orderId,
        total:     order.total,
        status:    order.status,
        readyAt:   order.readyAt,
        createdAt: order.createdAt,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── GET /api/orders ─────────────────────────────────────────────────────────
// Get all orders for the logged-in user (newest first)
router.get("/", async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .select("-user -__v");

    res.json({ success: true, count: orders.length, data: orders });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── GET /api/orders/:orderId ─────────────────────────────────────────────────
// Get a single order by its human-readable orderId (e.g. ORD123456)
router.get("/:orderId", async (req, res) => {
  try {
    const order = await Order.findOne({
      orderId: req.params.orderId,
      user: req.user._id,       // users can only see their own orders
    });

    if (!order) return res.status(404).json({ success: false, message: "Order not found" });

    res.json({ success: true, data: order });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── PATCH /api/orders/:orderId/status ───────────────────────────────────────
// Update order status. In production this would be canteen-staff only.
// For now any authenticated user can update (extend with an isAdmin check as needed).
// Body: { status: "Ready" | "Collected" }
router.patch("/:orderId/status", async (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ["Preparing", "Ready", "Collected"];

    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: `Status must be one of: ${allowed.join(", ")}` });
    }

    const order = await Order.findOneAndUpdate(
      { orderId: req.params.orderId },
      { status },
      { new: true }
    );

    if (!order) return res.status(404).json({ success: false, message: "Order not found" });

    res.json({ success: true, data: { orderId: order.orderId, status: order.status } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
