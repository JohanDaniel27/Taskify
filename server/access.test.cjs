const { test } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server-core");

test("only project members can access tasks", async t => {
  const db = await MongoMemoryServer.create();
  t.after(async () => { await mongoose.disconnect(); await db.stop(); });
  process.env.DATABASE_URL = db.getUri();
  process.env.JWT_SECRET = require("node:crypto").randomBytes(32).toString("hex");
  const app = require("./dist/app").default;
  await mongoose.connect(process.env.DATABASE_URL);
  const api = request(app);
  async function account(name) {
    const data = { name, email: name + "@example.com", password: "test-password" };
    await api.post("/api/auth/register").send(data).expect(201);
    const { body } = await api.post("/api/auth/login").send(data).expect(200);
    return "Bearer " + body.token;
  }
  const owner = await account("owner");
  const other = await account("other");
  const user = await mongoose.model("User").findOne({ name: "owner" });
  const workspace = '/api/workspaces/' + user.workspaceId;
  for (const method of ['get', 'put', 'delete']) {
    await api[method](workspace).set('Authorization', other).expect(404);
  }
  const peers = await api.get('/api/members').set('Authorization', other).expect(200);
  assert.deepEqual(peers.body.map(m => m.name), ['other']);
  await api.put('/api/members/' + user.id).set('Authorization', other).send({name:'changed'}).expect(403);
  await api.delete('/api/members/' + user.id).set('Authorization', other).expect(403);
  await api.post('/api/projects').set('Authorization', other)
    .send({ name: 'Foreign', workspaceId: user.workspaceId }).expect(403);
  const project = await api.post("/api/projects").set("Authorization", owner)
    .send({ name: "Private", workspaceId: user.workspaceId }).expect(201);
  const data = { title: "Private task", projectId: project.body.id };
  const task = await api.post("/api/tasks").set("Authorization", owner).send(data).expect(201);
  const url = "/api/tasks/" + task.body.id;
  const list = await api.get("/api/tasks").set("Authorization", other).expect(200);
  assert.equal(list.body.length, 0);
  await api.post("/api/tasks").set("Authorization", other).send(data).expect(403);
  for (const method of ["get", "put", "delete"]) {
    await api[method](url).set("Authorization", other).expect(404);
  }
  await api.put(url).set("Authorization", owner).send({ status: "Done" }).expect(200);
  const feed = url + '/activity';
  await api.post(feed).set('Authorization',other).send({text:'private'}).expect(404);
  await api.get(feed).set('Authorization',other).expect(404);
  await api.post(feed).set('Authorization',owner).send({text:' '}).expect(400);
  await api.post(feed).set('Authorization',owner).send({text:'Ready',actor:'fake'}).expect(201);
  const history = await api.get(feed).set('Authorization',owner).expect(200);
  assert.equal(history.body[0].actor,'owner');
  assert.equal(history.body[0].text,'Ready');
  assert.equal(history.body[1].text,'Moved to Done');
  const subtasks = [{title:'Review', done:true}];
  await api.put(url).set('Authorization',owner).send({subtasks}).expect(200);
  await api.put(url).set('Authorization',owner).send({subtasks:[{title:''}]}).expect(400);
  const saved = await api.get(url).set('Authorization',owner).expect(200);
  assert.deepEqual(saved.body.subtasks,subtasks);
  await api.delete(url).set("Authorization", owner).expect(204);
});
