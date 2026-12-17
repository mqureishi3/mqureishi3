const express = require("express");
const mongoose = require("mongoose");
const Project = require("../models/Project");
const User = require("../models/User");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

const validId = value => /^[a-f\\d]{24}$/i.test(String(value || ""));
const allowedStatuses = ["planned", "active", "on-hold", "completed"];

async function validateMembers(memberIds) {
  if (!Array.isArray(memberIds)) return null;
  if (memberIds.some(id => !validId(id))) return null;
  const unique = [...new Set(memberIds.map(String))];
  const count = await User.countDocuments({ _id: { $in: unique } });
  return count === unique.length ? unique : null;
}

router.get("/", async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
    const filter = {};
    if (req.query.status) {
      if (!allowedStatuses.includes(req.query.status)) return res.status(400).json({ message: "Invalid project status." });
      filter.status = req.query.status;
    }
    if (req.user.role !== "admin") filter.$or = [{ createdBy: req.user._id }, { members: req.user._id }];
    if (req.query.search && String(req.query.search).trim()) filter.$text = { $search: String(req.query.search).trim() };
    const [items, total] = await Promise.all([
      Project.find(filter).populate("createdBy", "name email").populate("members", "name email")
        .sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Project.countDocuments(filter)
    ]);
    res.json({ items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
});

router.post("/", requireRole("admin"), async (req, res, next) => {
  try {
    const name = String(req.body.name || "").trim();
    if (!name) return res.status(400).json({ message: "Project name is required." });
    if (req.body.status && !allowedStatuses.includes(req.body.status)) return res.status(400).json({ message: "Invalid project status." });
    const members = await validateMembers(req.body.members || []);
    if (!members) return res.status(400).json({ message: "Every member must be a valid existing user." });
    const project = await Project.create({
      name, description: req.body.description || "", clientName: req.body.clientName || "",
      status: req.body.status || "planned", dueDate: req.body.dueDate || null,
      createdBy: req.user._id, members
    });
    res.status(201).json({ project });
  } catch (error) { next(error); }
});

router.get("/:id", async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid project id." });
    const filter = { _id: req.params.id };
    if (req.user.role !== "admin") filter.$or = [{ createdBy: req.user._id }, { members: req.user._id }];
    const project = await Project.findOne(filter).populate("createdBy", "name email").populate("members", "name email");
    if (!project) return res.status(404).json({ message: "Project not found." });
    res.json({ project });
  } catch (error) { next(error); }
});

router.patch("/:id", async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid project id." });
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: "Project not found." });
    if (req.user.role !== "admin" && !project.createdBy.equals(req.user._id)) return res.status(403).json({ message: "Only an admin or project creator can edit this project." });
    const fields = ["name", "description", "clientName", "dueDate"];
    for (const field of fields) if (Object.prototype.hasOwnProperty.call(req.body, field)) project[field] = req.body[field];
    if (Object.prototype.hasOwnProperty.call(req.body, "status")) {
      if (!allowedStatuses.includes(req.body.status)) return res.status(400).json({ message: "Invalid project status." });
      project.status = req.body.status;
    }
    if (Object.prototype.hasOwnProperty.call(req.body, "members")) {
      const members = await validateMembers(req.body.members);
      if (!members) return res.status(400).json({ message: "Every member must be a valid existing user." });
      project.members = members;
    }
    await project.save();
    res.json({ project });
  } catch (error) { next(error); }
});

router.delete("/:id", requireRole("admin"), async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid project id." });
    const project = await Project.findByIdAndDelete(req.params.id);
    if (!project) return res.status(404).json({ message: "Project not found." });
    await require("../models/Task").deleteMany({ project: project._id });
    res.json({ message: "Project and its tasks deleted." });
  } catch (error) { next(error); }
});

module.exports = router;
