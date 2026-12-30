const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { MongoMemoryServer } = require('mongodb-memory-server-core');
const mongoose = require('mongoose');
const express = require('express');
const path = require('node:path');
const http = require('node:http');
const { Server } = require('socket.io');
const statuses = ['In Progress', 'Backlog', 'Todo', 'In Review', 'Done'];

async function run() {
  const db = await MongoMemoryServer.create();
  let browser, io;
  try {
    process.env.DATABASE_URL = db.getUri();
    process.env.JWT_SECRET = require('node:crypto').randomBytes(32).toString('hex');
    await mongoose.connect(process.env.DATABASE_URL);
    const app = require('./dist/app').default;
    delete process.env.RESEND_API_KEY;
    const server = http.createServer(app);
    io = new Server(server);
    require('./dist/sockets').setupSockets(io);
    app.set('io', io);
    const dist = path.resolve(__dirname, '../client/dist');
    app.use(express.static(dist));
    app.get('*', (_, res) => res.sendFile(path.join(dist, 'index.html')));
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const url = 'http://127.0.0.1:' + server.address().port;
    browser = await chromium.launch({channel: process.env.CHROME_CHANNEL || 'chrome'});
    const page = await browser.newPage({viewport:{width:1650,height:1050}});
    page.setDefaultTimeout(3500);
    let token;
    async function api(endpoint, data, method = data ? 'post' : 'get') {
      const res = await page.request[method](url + '/api/' + endpoint, {
        data, headers: {Authorization: 'Bearer ' + token}
      });
      assert.ok(res.ok(), endpoint + ' ' + res.status());
      return res.json();
    }
    const credentials = {name:'Board test',email:'board@example.org',password:'local-test-123'};
    await api('auth/register', credentials);
    const login = await api('auth/login', credentials);
    token = login.token;
    await page.addInitScript(t => localStorage.setItem('token',t), token);
    const project = await api('projects', {name:'Test',workspaceId:(await api('workspaces'))[0].id});
    const create = (title,status) => api('tasks',{title,status,projectId:project.id,assigneeId:login.user.id});
    const task = await create('Move me', statuses[0]);
    const column = status => page.getByRole('heading',{name:status,exact:true}).locator('../..');
    const card = status => column(status).getByText('Move me',{exact:true});
    const writes = [];
    page.on('request', r => {if (r.method()==='PUT') writes.push(r.postDataJSON().status)});
    page.on('pageerror', e => console.error(e.message));
    async function drag(from,to,mode='empty') {
      const source = card(from);
      await source.waitFor();
      const a = await source.boundingBox();
      const b = await (mode==='occupied' ? column(to).getByText('Anchor '+to) : column(to)).boundingBox();
      const mouse = page.mouse;
      await mouse.move(a.x+25,a.y+9);
      await mouse.down();
      await mouse.move(a.x+25,a.y+23);
      await mouse.move(b.x+(mode==='edge'?b.width-4:b.width/2),b.y+(mode==='occupied'?9:260),{steps:8});
      if(mode==='cancel') await page.keyboard.press('Escape');
      await mouse.up();
    }
    await page.goto(url);
    await card('In Progress').click();
    const due = new Date();
    const date = [due.getFullYear(),String(due.getMonth()+1).padStart(2,'0'),'12'].join('-');
    await page.locator('input[type=date]').fill(date);
    await page.getByLabel('New subtask').fill('Check design');
    await page.getByLabel('New subtask').press('Enter');
    await page.getByLabel('Check design',{exact:true}).check();
    await page.getByRole('button',{name:'Save Changes'}).click();
    await page.getByText('1/1 subtasks').waitFor();
    await page.reload();
    await page.getByRole('button',{name:'Calendar',exact:true}).click();
    await page.locator('time[datetime="'+date+'"]').locator('..').getByText('Move me').click();
    assert.equal(await page.locator('input[type=date]').inputValue(),date);
    assert.ok(await page.getByLabel('Check design',{exact:true}).isChecked());
    console.log('Calendar date and subtask completion survived reload');
    const admin = await browser.newPage({viewport:{width:390,height:844}});
    await admin.addInitScript(t=>localStorage.setItem('token',t),token);
    await admin.goto(url+'/members');
    await admin.getByLabel('Invitation email').waitFor();
    assert.ok(await admin.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await admin.getByLabel('Invitation email').fill('newcomer@example.org');
    await admin.getByRole('button',{name:'Send invitation'}).click();
    const invite = await admin.getByLabel('Invitation link').inputValue();
    const newcomer = await browser.newPage();
    newcomer.setDefaultTimeout(6500);
    await newcomer.goto(url+'/invite'+new URL(invite).hash);
    await newcomer.getByRole('button',{name:'Register',exact:true}).first().click();
    await newcomer.locator('input[name=name]').fill('Newcomer');
    await newcomer.locator('input[name=email]').fill('newcomer@example.org');
    await newcomer.locator('input[name=password]').fill('temporary-fixture');
    await newcomer.locator('button[type=submit]').click();
    await newcomer.getByRole('button',{name:'Accept invitation'}).click();
    await newcomer.getByText('Move me',{exact:true}).waitFor();
    await newcomer.getByRole('button',{name:/2 members/}).waitFor();
    assert.equal(await newcomer.getByRole('button',{name:'Delete project'}).count(),0);
    await newcomer.close();
    await admin.close();
    console.log('Invitation, signup and project access passed');
    const guest = {...credentials,email:'guest@example.org',name:'Guest'};
    await api('auth/register',guest);
    const guestLogin = await api('auth/login',guest);
    await api('projects/'+project.id+'/members',{email:guest.email});
    const second = await browser.newPage();
    second.setDefaultTimeout(5000);
    await second.addInitScript(t=>localStorage.setItem('token',t),guestLogin.token);
    await second.goto(url);
    await second.getByText('Move me',{exact:true}).waitFor();
    await page.getByLabel('Comment',{exact:true}).fill('Please review');
    await page.getByRole('button',{name:'Post',exact:true}).click();
    await second.getByRole('status').filter({hasText:'Please review'}).waitFor();
    await second.setViewportSize({width:390,height:844});
    await second.goto(url+'/notifications');
    await second.getByRole('button',{name:'Mark read',exact:true}).click();
    await second.getByText('0 unread').waitFor();
    await second.reload();
    await second.getByText('0 unread').waitFor();
    await second.getByText('Board test \u00b7 Please review').waitFor();
    assert.ok(await second.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await second.close();
    await page.reload();
    await card('In Progress').click();
    await page.getByText('Please review',{exact:true}).waitFor();
    console.log('Live notification and comment persistence passed');
    // Each stride visits all five columns and returns to In Progress.
    for (const [mode,route] of [['empty','/'],['occupied','/projects/'+project.id],['edge','/my-tasks']]) {
      if (mode==='occupied') {
        for (const status of statuses) await create('Anchor '+status,status);
      }
      await page.goto(url+route);
      for (let stride=1; stride<5; stride++) {
        for (let i=0; i<5; i++) {
          const from = statuses[(i*stride)%5];
          const to = statuses[((i+1)*stride)%5];
          await card(from).waitFor();
          writes.length=0;
          const response = page.waitForResponse(r => r.request().method()==='PUT', {timeout:4000});
          await Promise.all([drag(from,to,mode),response.then(r=>assert.ok(r.ok()))]);
          assert.deepEqual(writes,[to],mode+' '+from+' -> '+to);
          await card(to).waitFor();
          assert.equal((await api('tasks/'+task.id)).status,to);
          await page.reload();
          await card(to).waitFor();
          assert.equal(await page.getByText('Move me',{exact:true}).count(),1);
        }
      }
      console.log(mode, '20/20 moves saved and reloaded');
    }
    const current = statuses[0];
    writes.length=0;
    await drag(current,current);
    await drag(current,'Done','cancel');
    const a = await card(current).boundingBox();
    await page.mouse.move(a.x+15,a.y+10);
    await page.mouse.down();
    await page.mouse.move(300,60,{steps:14});
    await page.mouse.up();
    await page.waitForTimeout(250);
    assert.deepEqual(writes,[]);
    await page.route('**/api/tasks/'+task.id, r=>r.fulfill({status:503,json:{message:'Unavailable'}}),{times:1});
    await drag(current,'Done');
    await page.getByRole('alert').waitFor();
    await card(current).waitFor();
    assert.equal((await api('tasks/'+task.id)).status,current);
    await drag(current,'Done');
    await card('Done').waitFor();
    await page.locator('[aria-busy=true]').waitFor({state:'detached'});
    assert.equal((await api('tasks/'+task.id)).status,'Done');
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setTouchEmulationEnabled', {enabled:true});
    const source = await card('Done').boundingBox();
    const target = await column('In Progress').boundingBox();
    const touch = (type, x, y) => session.send('Input.dispatchTouchEvent',{
      type, touchPoints: type==='touchEnd' ? [] : [{x,y}]
    });
    await touch('touchStart',source.x+10,source.y+10);
    await page.waitForTimeout(300);
    await touch('touchMove',target.x+60,target.y+90);
    await page.waitForTimeout(100);
    await touch('touchEnd');
    await card('In Progress').waitFor();
    await page.locator('[aria-busy=true]').waitFor({state:'detached'});
    assert.equal((await api('tasks/'+task.id)).status,'In Progress');
    console.log('Touch drag passed');
    await page.goto(url+'/projects/'+project.id);
    const remove = page.getByRole('button',{name:'Delete project',exact:true});
    await remove.click();
    const dialog = page.getByRole('dialog');
    const confirm = dialog.getByRole('button',{name:'Delete permanently'});
    assert.ok(await confirm.isDisabled());
    await dialog.getByRole('textbox').fill('Wrong project');
    assert.ok(await confirm.isDisabled());
    await dialog.getByRole('button',{name:'Cancel'}).click();
    await card('In Progress').waitFor();
    await remove.click();
    await dialog.getByRole('textbox').fill(project.name);
    await confirm.click();
    await page.waitForURL(url+'/');
    await page.getByText('Start your first project').waitFor();
    await page.reload();
    await page.getByText('Start your first project').waitFor();
    assert.equal((await api('projects')).length,0);
    console.log('Admin deletion, cancellation, name confirmation and reload passed');
    console.log('Same column, Escape, outside, failed save and retry passed');
  } finally {
    await browser?.close();
    await io?.close();
    await mongoose.disconnect();
    await db.stop();
  }
}
run().catch(e=>{console.error(e);process.exitCode=1});
