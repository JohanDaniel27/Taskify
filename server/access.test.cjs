const { test } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const request = require("supertest");
const { MongoMemoryReplSet } = require("mongodb-memory-server-core");

test("only project members can access tasks", async t => {
  const db = await MongoMemoryReplSet.create({replSet:{count:1}});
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
  const inbox = auth => api.get('/api/notifications').set('Authorization',auth).expect(200);
  assert.equal((await inbox(other)).body.items.length,0);
  await api.post('/api/projects/'+project.body.id+'/members').set('Authorization',owner)
    .send({email:'other@example.com'}).expect(201);
  assert.equal((await inbox(other)).body.items.length,0);
  await api.post(feed).set('Authorization',owner).send({text:'Team update'}).expect(201);
  const notices = (await inbox(other)).body;
  assert.equal(notices.unread,1);
  assert.equal(notices.items[0].text,'Team update');
  assert.equal(notices.items[0].recipients,undefined);
  assert.equal((await inbox(owner)).body.unread,0);
  await api.put('/api/notifications/read').set('Authorization',other).send({id:notices.items[0]._id}).expect(204);
  assert.equal((await inbox(other)).body.unread,0);
  const peer = await mongoose.model('User').findOne({name:'other'});
  await api.delete('/api/projects/'+project.body.id+'/members/'+peer.id).set('Authorization',owner).expect(204);
  assert.equal((await inbox(other)).body.items.length,0);
  const invites = '/api/invitations/'+project.body.id;
  const invite = (auth,email) => api.post(invites).set('Authorization',auth).send({email});
  const accept = (auth,link) => api.post('/api/invitations/accept').set('Authorization',auth)
    .send({token:new URL(link).hash.slice(1)});
  delete process.env.RESEND_API_KEY;
  await invite(other,'guest@example.com').expect(403);
  const pending = await invite(owner,'guest@example.com').expect(201);
  assert.equal(pending.body.delivery,'manual');
  const guest = await account('guest');
  await accept(other,pending.body.link).expect(403);
  await accept(guest,pending.body.link).expect(200);
  await accept(guest,pending.body.link).expect(410);
  await api.get(url).set('Authorization',guest).expect(200);
  await invite(guest,'more@example.com').expect(403);
  const revoke = await invite(owner,'other@example.com').expect(201);
  const invitations = await api.get(invites).set('Authorization',owner).expect(200);
  assert.equal(invitations.body[0].digest,undefined);
  await api.delete(invites+'/'+invitations.body[0]._id).set('Authorization',owner).expect(204);
  await accept(other,revoke.body.link).expect(410);
  const expired = await invite(owner,'expired@example.com').expect(201);
  await mongoose.model('Invitation').updateOne({email:'expired@example.com'},{expiresAt:new Date(0)});
  await accept(other,expired.body.link).expect(410);
  const previousFetch = global.fetch;
  const originalSender = process.env.INVITE_FROM;
  process.env.RESEND_API_KEY = 'local-fixture';
  process.env.INVITE_FROM = 'Taskify <test@example.com>';
  try {
    let request;
    global.fetch = async (url, options) => {
      request = {url, payload:JSON.parse(options.body)};
      return {ok:true};
    };
    const queued = await invite(owner,'queue@example.com').expect(201);
    assert.equal(queued.body.delivery,'queued');
    assert.equal(request.url,'https://api.resend.com/emails');
    assert.deepEqual(request.payload.to,['queue@example.com']);
    assert.ok(request.payload.text.includes(queued.body.link));
    global.fetch = async () => ({ok:false});
    const failed = await invite(owner,'failed@example.com').expect(201);
    assert.equal(failed.body.delivery,'failed');
    assert.ok(failed.body.link);
  } finally {
    global.fetch = previousFetch;
    delete process.env.RESEND_API_KEY;
    if (originalSender) process.env.INVITE_FROM = originalSender;
    else delete process.env.INVITE_FROM;
  }
  await api.delete(url).set("Authorization", owner).expect(204);
  const target = '/api/projects/'+project.body.id;
  const remaining = await api.post('/api/projects').set('Authorization',owner)
    .send({name:'Keep me',workspaceId:user.workspaceId}).expect(201);
  const keep = await api.post('/api/tasks').set('Authorization',owner)
    .send({...data,projectId:remaining.body.id}).expect(201);
  const doomed = await api.post('/api/tasks').set('Authorization',owner).send(data).expect(201);
  await api.post('/api/tasks/'+doomed.body.id+'/activity').set('Authorization',guest)
    .send({text:'Project note'}).expect(201);
  await api.delete(target).expect(401);
  for (const actor of [other,guest]) await api.delete(target).set('Authorization',actor).expect(403);
  await api.get(target).set('Authorization',owner).expect(200);
  await api.delete(target).set('Authorization',owner).expect(204);
  for (const name of ['Task','TaskActivity','Invitation','ProjectMember']) {
    assert.equal(await mongoose.model(name).countDocuments({projectId:project.body.id}),0,name);
  }
  assert.equal(await mongoose.model('Project').findById(project.body.id),null);
  await api.get('/api/tasks/'+keep.body.id).set('Authorization',owner).expect(200);
  await api.get('/api/auth/me').set('Authorization',guest).expect(200);
});
