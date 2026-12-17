const express = require("express");
const Client = require("../models/Client");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const filter = req.user.role === "admin" ? {} : { createdBy: req.user._id };
    if (req.query.search && String(req.query.search).trim()) filter.$text = { $search: String(req.query.search).trim() };
    const items = await Client.find(filter).sort({ createdAt: -1 }).limit(100);
    res.json({ items });
  } catch (error) { next(error); }
});

router.post("/", async (req, res, next) => {
  try {
    const name = String(req.body.name || "").trim();
    if (!name) return res.status(400).json({ message: "Client name is required." });
    const client = await Client.create({
      name, company: req.body.company || "", email: req.body.email || "",
      phone: req.body.phone || "", notes: req.body.notes || "", createdBy: req.user._id
    });
    res.status(201).json({ client });
  } catch (error) { next(error); }
});

router.patch("/:id", async (req, res, next) => {
  try {
    if (!/^[a-f\\d]{24}$/i.test(req.params.id)) return res.status(400).json({ message: "Invalid client id." });
    const filter = { _id: req.params.id };
    if (req.user.role !== "admin") filter.createdBy = req.user._id;
    const client = await Client.findOne(filter);
    if (!client) return res.status(404).json({ message: "Client not found." });
    for (const field of ["name", "company", "email", "phone", "notes"]) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) client[field] = req.body[field];
    }
    await client.save();
    res.json({ client });
  } catch (error) { next(error); }
});

router.delete("/:id", requireRole("admin"), async (req, res, next) => {
  try {
    if (!/^[a-f\\d]{24}$/i.test(req.params.id)) return res.status(400).json({ message: "Invalid client id." });
    const client = await Client.findByIdAndDelete(req.params.id);
    if (!client) return res.status(404).json({ message: "Client not found." });
    res.json({ message: "Client deleted." });
  } catch (error) { next(error); }
});

module.exports = router;
