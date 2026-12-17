const express = require("express");
const User = require("../models/User");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

router.use(requireAuth, requireRole("admin"));

router.get("/", async (_req, res, next) => {
  try {
    const items = await User.find({}, "name email role createdAt")
      .sort({ name: 1 })
      .limit(200);
    res.json({ items });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
