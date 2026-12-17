const express = require("express");
const Project = require("../models/Project");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
    const filter = {};

    if (req.query.status) {
      const allowed = ["planned", "active", "on-hold", "completed"];
      if (!allowed.includes(req.query.status)) {
        return res.status(400).json({ message: "Invalid project status." });
      }
      filter.status = req.query.status;
    }

    if (req.user.role !== "admin") {
      filter.$or = [{ createdBy: req.user._id }, { members: req.user._id }];
    }

    if (req.query.search && String(req.query.search).trim()) {
      filter.$text = { $search: String(req.query.search).trim() };
    }

    const [items, total] = await Promise.all([
      Project.find(filter)
        .populate("createdBy", "name email")
        .populate("members", "name email")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Project.countDocuments(filter)
    ]);

    res.json({
      items,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    next(error);
  }
});

router.post("/", requireRole("admin"), async (req, res, next) => {
  try {
    const name = String(req.body.name || "").trim();
    if (!name) return res.status(400).json({ message: "Project name is required." });

    const project = await Project.create({
      name,
      description: req.body.description || "",
      clientName: req.body.clientName || "",
      status: req.body.status || "planned",
      dueDate: req.body.dueDate || null,
      createdBy: req.user._id,
      members: Array.isArray(req.body.members) ? req.body.members : []
    });

    res.status(201).json({ project });
  } catch (error) {
    next(error);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
      return res.status(400).json({ message: "Invalid project id." });
    }
    const filter = { _id: req.params.id };
    if (req.user.role !== "admin") {
      filter.$or = [{ createdBy: req.user._id }, { members: req.user._id }];
    }
    const project = await Project.findOne(filter)
      .populate("createdBy", "name email")
      .populate("members", "name email");
    if (!project) return res.status(404).json({ message: "Project not found." });
    res.json({ project });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
