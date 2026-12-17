import mongoose from "mongoose";

const projectSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 140 },
  description: { type: String, maxlength: 2000, default: "" },
  client: { type: mongoose.Schema.Types.ObjectId, ref: "Client", required: true },
  status: { type: String, enum: ["planned", "active", "on_hold", "completed"], default: "planned" },
  priority: { type: String, enum: ["low", "medium", "high"], default: "medium" },
  startDate: Date,
  dueDate: Date,
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true });

projectSchema.index({ status: 1, dueDate: 1 });
export const Project = mongoose.model("Project", projectSchema);
