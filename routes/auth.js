const express = require("express");
const jwt     = require("jsonwebtoken");
const User    = require("../models/User");
const { protect } = require("../middleware/auth");

const router = express.Router();

// Helper: create & return a signed JWT
const signToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

// ─── POST /api/auth/register ─────────────────────────────────────────────────
// Body: { name, username, password }
router.post("/register", async (req, res) => {
  try {
    const { name, username, password } = req.body;

    if (!name || !username || !password) {
      return res.status(400).json({ success: false, message: "All fields are required" });
    }

    const existing = await User.findOne({ username: username.toLowerCase() });
    if (existing) {
      return res.status(409).json({ success: false, message: "Username already taken" });
    }

    const user = await User.create({ name, username, password });

    res.status(201).json({
      success: true,
      token: signToken(user._id),
      user: { id: user._id, name: user.name, username: user.username },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── POST /api/auth/login ────────────────────────────────────────────────────
// Body: { username, password }
// This is what your loginForm submit calls.
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ success: false, message: "Username and password required" });
    }

    // password is select:false in schema, so we explicitly select it here
    const user = await User.findOne({ username: username.toLowerCase() }).select("+password");

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    res.json({
      success: true,
      token: signToken(user._id),
      user: { id: user._id, name: user.name, username: user.username },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── GET /api/auth/me ────────────────────────────────────────────────────────
// Returns currently logged-in user (used to rehydrate session on page load)
router.get("/me", protect, (req, res) => {
  res.json({
    success: true,
    user: { id: req.user._id, name: req.user.name, username: req.user.username },
  });
});

module.exports = router;
