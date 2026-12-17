const express = require("express");
const Task = require("../models/Task");
const Project = require("../models/Project");
const User = require("../models/User");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);
const validId = value => /^[a-f\\d]{24}$/i.test(String(value || ""));

async function canAccessProject(projectId, user) {
  const filter = { _id: projectId };
  if (user.role !== "admin") filter.$or = [{ createdBy: user._id }, { members: user._id }];
  return Project.findOne(filter).select("_id createdBy members");
}

router.get("/", async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.project) {
      if (!validId(req.query.project)) return res.status(400).json({ message: "Invalid project id." });
      const project = await canAccessProject(req.query.project, req.user);
      if (!project) return res.status(404).json({ message: "Project not found." });
      filter.project = project._id;
    } else if (req.user.role !== "admin") {
      const projects = await Project.find({ $or: [{ createdBy: req.user._id }, { members: req.user._id }] }).distinct("_id");
      filter.project = { $in: projects };
    }
    if (req.query.status) {
      if (!["todo", "in-progress", "done"].includes(req.query.status)) return res.status(400).json({ message: "Invalid task status." });
      filter.status = req.query.status;
    }
    if (req.user.role !== "admin") filter.$or = [{ assignedTo: req.user._id }, { createdBy: req.user._id }];
    const items = await Task.find(filter).populate("project", "name status")
      .populate("assignedTo", "name email").populate("createdBy", "name email")
      .sort({ createdAt: -1 }).limit(100);
    res.json({ items });
  } catch (error) { next(error); }
});

router.post("/", async (req, res, next) => {
  try {
    const title = String(req.body.title || "").trim();
    const projectId = String(req.body.projectId || "");
    if (!title) return res.status(400).json({ message: "Task title is required." });
    if (!validId(projectId)) return res.status(400).json({ message: "A valid projectId is required." });
    const project = await canAccessProject(projectId, req.user);
    if (!project) return res.status(404).json({ message: "Project not found." });

    let assignedTo = null;
    if (req.body.assignedTo) {
      if (!validId(req.body.assignedTo)) return res.status(400).json({ message: "Invalid assignee id." });
      const assignee = await User.findById(req.body.assignedTo).select("_id");
      if (!assignee) return res.status(400).json({ message: "Assignee does not exist." });
      const isProjectMember = project.members.some(memberId => memberId.equals(assignee._id));
      if (!project.createdBy.equals(assignee._id) && !isProjectMember) {
        return res.status(400).json({ message: "Assignee must belong to the project." });
      }
      assignedTo = assignee._id;
    }

    const task = await Task.create({
      title, description: req.body.description || "", priority: req.body.priority || "medium",
      dueDate: req.body.dueDate || null, project: project._id, createdBy: req.user._id, assignedTo
    });
    res.status(201).json({ task });
  } catch (error) { next(error); }
});

router.patch("/:id", async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid task id." });
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found." });
    const project = await canAccessProject(task.project, req.user);
    if (!project) return res.status(404).json({ message: "Task not found." });
    const isCreator = task.createdBy.equals(req.user._id);
    const isAssignee = task.assignedTo && task.assignedTo.equals(req.user._id);
    if (req.user.role !== "admin" && !isCreator && !isAssignee) {
      return res.status(403).json({ message: "You cannot update this task." });
    }

    // Assignees can report progress, but only the creator or an admin can edit task details.
    if (req.user.role !== "admin" && !isCreator && isAssignee) {
      const detailFields = ["title", "description", "priority", "dueDate", "assignedTo"];
      if (detailFields.some(field => Object.prototype.hasOwnProperty.call(req.body, field))) {
        return res.status(403).json({ message: "Only the task creator or an admin can edit task details." });
      }
    }

    for (const key of ["title", "description", "status", "priority", "dueDate"]) {
      if (Object.prototype.hasOwnProperty.call(req.body, key)) task[key] = req.body[key];
    }
    if (Object.prototype.hasOwnProperty.call(req.body, "assignedTo")) {
      if (req.user.role !== "admin" && !isCreator) return res.status(403).json({ message: "Only the task creator or an admin can assign this task." });
      if (req.body.assignedTo === null || req.body.assignedTo === "") {
        task.assignedTo = null;
      } else {
        if (!validId(req.body.assignedTo)) return res.status(400).json({ message: "Invalid assignee id." });
        const assignee = await User.findById(req.body.assignedTo).select("_id");
        if (!assignee) return res.status(400).json({ message: "Assignee does not exist." });
        const isProjectMember = project.members.some(memberId => memberId.equals(assignee._id));
        if (!project.createdBy.equals(assignee._id) && !isProjectMember) return res.status(400).json({ message: "Assignee must belong to the project." });
        task.assignedTo = assignee._id;
      }
    }
    await task.save();
    res.json({ task });
  } catch (error) { next(error); }
});

module.exports = router;
