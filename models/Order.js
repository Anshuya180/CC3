const mongoose = require("mongoose");

// Each item line inside an order
const orderItemSchema = new mongoose.Schema(
  {
    menuItemId: { type: mongoose.Schema.Types.ObjectId, ref: "MenuItem" },
    id:         Number,          // keep the numeric id so frontend mapping still works
    name:       String,
    price:      Number,
    qty:        { type: Number, min: 1 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      unique: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    items:        [orderItemSchema],
    subtotal:     { type: Number, required: true },
    tax:          { type: Number, required: true },
    prepCharge:   { type: Number, default: 10 },
    total:        { type: Number, required: true },
    instructions: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Preparing", "Ready", "Collected"],
      default: "Preparing",
    },
    readyAt: Date,    // estimated pickup time (set on creation)
  },
  { timestamps: true }
);

// Auto-generate a readable order ID before saving if not provided
orderSchema.pre("save", function (next) {
  if (!this.orderId) {
    this.orderId = "ORD" + Date.now().toString().slice(-6);
  }
  next();
});

module.exports = mongoose.model("Order", orderSchema);
