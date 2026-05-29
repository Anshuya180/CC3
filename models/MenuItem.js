const mongoose = require("mongoose");

const menuItemSchema = new mongoose.Schema(
  {
    name:        { type: String, required: true, trim: true },
    cat:         {
      type: String,
      required: true,
      enum: ["breakfast", "south", "north", "chinese", "beverages", "snacks", "combos"],
    },
    price:       { type: Number, required: true, min: 0 },
    veg:         { type: Boolean, default: true },
    rating:      { type: Number, default: 4.0, min: 0, max: 5 },
    desc:        { type: String, default: "" },
    img:         { type: String, default: "" },
    available:   { type: Boolean, default: true },  // lets canteen mark items unavailable
  },
  { timestamps: true }
);

module.exports = mongoose.model("MenuItem", menuItemSchema);
