const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.JWT_SECRET = "integration-test-secret-that-is-at-least-32-characters";
process.env.NODE_ENV = "test";

const app = require("../src/app");
const User = require("../src/models/User");
const Project = require("../src/models/Project");
const Task = require("../src/models/Task");

let mongo;
let admin;
let adminToken;

function tokenFor(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "10m" }
  );
}

test("authenticated API flows enforce roles, project visibility and task assignment", async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Promise.all([User.syncIndexes(), Project.syncIndexes(), Task.syncIndexes()]);

  admin = await User.create({
    name: "Workspace Admin",
    email: "admin@example.test",
    password: "test-password-123",
    role: "admin"
  });
  adminToken = tokenFor(admin);

  const unauthorized = await request(app).get("/api/projects");
  assert.equal(unauthorized.status, 401);

  const registration = await request(app).post("/api/auth/register").send({
    name: "Project Member",
    email: "member@example.test",
    password: "member-password-123",
    role: "admin"
  });
  assert.equal(registration.status, 201);
  assert.equal(registration.body.user.role, "member");
  assert.ok(registration.body.token);
  const memberToken = registration.body.token;

  const membersForbidden = await request(app)
    .get("/api/users")
    .set("Authorization", "Bearer " + memberToken);
  assert.equal(membersForbidden.status, 403);

  const adminMembers = await request(app)
    .get("/api/users")
    .set("Authorization", "Bearer " + adminToken);
  assert.equal(adminMembers.status, 200);
  assert.ok(adminMembers.body.items.some(item => item.email === "member@example.test"));

  const memberId = registration.body.user.id;

  const forbiddenCreate = await request(app)
    .post("/api/projects")
    .set("Authorization", "Bearer " + memberToken)
    .send({ name: "Not allowed" });
  assert.equal(forbiddenCreate.status, 403);

  const projectResponse = await request(app)
    .post("/api/projects")
    .set("Authorization", "Bearer " + adminToken)
    .send({ name: "Integration Project", members: [memberId], status: "active" });
  assert.equal(projectResponse.status, 201);
  const projectId = projectResponse.body.project._id;

  const visibleProjects = await request(app)
    .get("/api/projects")
    .set("Authorization", "Bearer " + memberToken);
  assert.equal(visibleProjects.status, 200);
  assert.equal(visibleProjects.body.items.length, 1);
  assert.equal(visibleProjects.body.items[0]._id, projectId);

  const taskResponse = await request(app)
    .post("/api/tasks")
    .set("Authorization", "Bearer " + adminToken)
    .send({ title: "Verify API workflow", projectId, assignedTo: memberId });
  assert.equal(taskResponse.status, 201);
  assert.equal(taskResponse.body.task.assignedTo.toString(), memberId.toString());

  const sharedTaskResponse = await request(app)
    .post("/api/tasks")
    .set("Authorization", "Bearer " + adminToken)
    .send({ title: "Shared planning task", projectId });
  assert.equal(sharedTaskResponse.status, 201);

  const memberTasks = await request(app)
    .get("/api/tasks")
    .set("Authorization", "Bearer " + memberToken);
  assert.equal(memberTasks.status, 200);
  assert.equal(memberTasks.body.items.length, 2);
  assert.deepEqual(
    memberTasks.body.items.map(item => item.title).sort(),
    ["Shared planning task", "Verify API workflow"]
  );

  const memberUpdatesOwnAssignedTask = await request(app)
    .patch("/api/tasks/" + taskResponse.body.task._id)
    .set("Authorization", "Bearer " + memberToken)
    .send({ status: "in-progress" });
  assert.equal(memberUpdatesOwnAssignedTask.status, 200);
  assert.equal(memberUpdatesOwnAssignedTask.body.task.status, "in-progress");

  const assigneeCannotEditTaskDetails = await request(app)
    .patch("/api/tasks/" + taskResponse.body.task._id)
    .set("Authorization", "Bearer " + memberToken)
    .send({ title: "Changed by assignee" });
  assert.equal(assigneeCannotEditTaskDetails.status, 403);
  const taskAfterForbiddenEdit = await Task.findById(taskResponse.body.task._id);
  assert.equal(taskAfterForbiddenEdit.title, "Verify API workflow");

  const secondRegistration = await request(app).post("/api/auth/register").send({
    name: "Second Member",
    email: "second-member@example.test",
    password: "second-member-password-123"
  });
  assert.equal(secondRegistration.status, 201);
  const secondMemberId = secondRegistration.body.user.id;
  const secondMemberToken = secondRegistration.body.token;

  const replaceProjectMembers = await request(app)
    .patch("/api/projects/" + projectId)
    .set("Authorization", "Bearer " + adminToken)
    .send({ members: [secondMemberId] });
  assert.equal(replaceProjectMembers.status, 200);
  assert.deepEqual(
    replaceProjectMembers.body.project.members.map(member => member.toString()),
    [secondMemberId]
  );

  const removedMemberCannotSeeProject = await request(app)
    .get("/api/projects/" + projectId)
    .set("Authorization", "Bearer " + memberToken);
  assert.equal(removedMemberCannotSeeProject.status, 404);

  const addedMemberCanSeeProject = await request(app)
    .get("/api/projects/" + projectId)
    .set("Authorization", "Bearer " + secondMemberToken);
  assert.equal(addedMemberCanSeeProject.status, 200);

  const invalidMemberUpdate = await request(app)
    .patch("/api/projects/" + projectId)
    .set("Authorization", "Bearer " + adminToken)
    .send({ members: ["not-an-object-id"] });
  assert.equal(invalidMemberUpdate.status, 400);

  const projectAfterInvalidMemberUpdate = await Project.findById(projectId);
  assert.deepEqual(
    projectAfterInvalidMemberUpdate.members.map(member => member.toString()),
    [secondMemberId]
  );

  const invalidProjectId = await request(app)
    .get("/api/projects/not-an-object-id")
    .set("Authorization", "Bearer " + memberToken);
  assert.equal(invalidProjectId.status, 400);
});

test.after(async () => {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  if (mongo) await mongo.stop();
});
