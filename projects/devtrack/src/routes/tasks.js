const express = require("express");
const Task = require("../models/Task");
const Project = require("../models/Project");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

async function canAccessProject(projectId, user) {
  const filter = { _id: projectId };
  if (user.role !== "admin") {
    filter.$or = [{ createdBy: user._id }, { members: user._id }];
  }
  return Project.findOne(filter).select("_id");
}

router.get("/", async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.project) {
      if (!/^[a-f\d]{24}$/i.test(req.query.project)) {
        return res.status(400).json({ message: "Invalid project id." });
      }
      const project = await canAccessProject(req.query.project, req.user);
      if (!project) return res.status(404).json({ message: "Project not found." });
      filter.project = project._id;
    } else if (req.user.role !== "admin") {
      const projects = await Project.find({
        $or: [{ createdBy: req.user._id }, { members: req.user._id }]
      }).distinct("_id");
      filter.project = { $in: projects };
    }

    if (req.query.status) {
      const statuses = ["todo", "in-progress", "done"];
      if (!statuses.includes(req.query.status)) {
        return res.status(400).json({ message: "Invalid task status." });
      }
      filter.status = req.query.status;
    }

    if (req.user.role !== "admin") {
      filter.$or = [{ assignedTo: req.user._id }, { createdBy: req.user._id }];
    }

    const tasks = await Task.find(filter)
      .populate("project", "name status")
      .populate("assignedTo", "name email")
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({ items: tasks });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const title = String(req.body.title || "").trim();
    const projectId = String(req.body.projectId || "");
    if (!title) return res.status(400).json({ message: "Task title is required." });
    if (!/^[a-f\d]{24}$/i.test(projectId)) {
      return res.status(400).json({ message: "A valid projectId is required." });
    }

    const project = await canAccessProject(projectId, req.user);
    if (!project) return res.status(404).json({ message: "Project not found." });

    const task = await Task.create({
      title,
      description: req.body.description || "",
      priority: req.body.priority || "medium",
      dueDate: req.body.dueDate || null,
      project: project._id,
      createdBy: req.user._id
    });

    res.status(201).json({ task });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
      return res.status(400).json({ message: "Invalid task id." });
    }

    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found." });

    const project = await canAccessProject(task.project, req.user);
    if (!project) return res.status(404).json({ message: "Task not found." });

    const isCreator = task.createdBy.equals(req.user._id);
    if (req.user.role !== "admin" && !isCreator && !task.assignedTo?.equals(req.user._id)) {
      return res.status(403).json({ message: "You cannot update this task." });
    }

    const allowed = ["title", "description", "status", "priority", "dueDate"];
    for (const key of allowed) {
      if (Object.prototype.hasOwnProperty.call(req.body, key)) {
        task[key] = req.body[key];
      }
    }

    await task.save();
    res.json({ task });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
