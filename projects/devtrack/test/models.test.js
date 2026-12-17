const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const User = require("../src/models/User");
const Project = require("../src/models/Project");
const Task = require("../src/models/Task");
const Client = require("../src/models/Client");

const id = () => new mongoose.Types.ObjectId();

test("User requires name, email and password", () => {
  const user = new User({});
  const error = user.validateSync();
  assert.ok(error);
  assert.ok(error.errors.name);
  assert.ok(error.errors.email);
  assert.ok(error.errors.password);
});

test("User defaults to member and does not select password by default", () => {
  const user = new User({ name: "Test User", email: "test@example.com", password: "password123" });
  assert.equal(user.role, "member");
  assert.equal(User.schema.path("password").options.select, false);
});

test("User rejects unsupported roles", () => {
  const user = new User({
    name: "Test User",
    email: "test@example.com",
    password: "password123",
    role: "owner"
  });
  assert.ok(user.validateSync().errors.role);
});

test("Project accepts supported status values and requires an owner", () => {
  const project = new Project({ name: "Website", createdBy: id(), status: "active" });
  assert.equal(project.validateSync(), undefined);
  const missingOwner = new Project({ name: "Website" });
  assert.ok(missingOwner.validateSync().errors.createdBy);
});

test("Project rejects unsupported status values", () => {
  const project = new Project({ name: "Website", createdBy: id(), status: "started" });
  assert.ok(project.validateSync().errors.status);
});

test("Task applies defaults and requires project and creator", () => {
  const task = new Task({ title: "Build login", project: id(), createdBy: id() });
  assert.equal(task.status, "todo");
  assert.equal(task.priority, "medium");
  assert.equal(task.validateSync(), undefined);

  const incomplete = new Task({ title: "Build login" });
  const error = incomplete.validateSync();
  assert.ok(error.errors.project);
  assert.ok(error.errors.createdBy);
});

test("Client requires a name and stores its creator", () => {
  const client = new Client({ name: "Acme", createdBy: id() });
  assert.equal(client.validateSync(), undefined);
  assert.ok(new Client({}).validateSync().errors.name);
  assert.ok(new Client({ name: "Acme" }).validateSync().errors.createdBy);
});

test("Task rejects unsupported status and priority values", () => {
  const task = new Task({
    title: "Build login",
    project: id(),
    createdBy: id(),
    status: "blocked",
    priority: "urgent"
  });
  const error = task.validateSync();
  assert.ok(error.errors.status);
  assert.ok(error.errors.priority);
});
