# Taskify

[Open Taskify](https://taskify-theta-bay.vercel.app) · [API health](https://taskify-api-3ii2.onrender.com/api/health) · [Deployment guide](DEPLOYMENT.md)

Taskify is a shared project board for organizing work, tracking deadlines and discussing tasks with teammates.

## Get started

1. [Register or sign in](https://taskify-theta-bay.vercel.app/login). New accounts get a personal workspace.
2. Select **New project** in the sidebar, or use the **+** next to Projects.
3. Open a project and select **New Task**. Choose a priority, assignee and due date.
4. Drag a card between **Backlog**, **Todo**, **In Progress**, **In Review** and **Done**. On touchscreens, press and hold before dragging. You can also open the card and edit its status.
5. Open a task to add subtasks, post a comment or review its recent activity.

### Views and collaboration

- **Home** supports board, list and calendar views. Search by task or teammate, filter by project or priority, and track completion.
- **My Tasks** shows work assigned to you across projects.
- **Members** lets project admins invite teammates, choose roles and revoke pending invitations. Links expire after seven days and require the invited email address. If email delivery is unavailable, copy the link and share it privately.
- **Notifications** shows teammates’ comments and task updates. Read status survives reloads.
- **Settings** lets you switch themes or sign out.

### Delete a project

Open the project from the sidebar. Select **Delete project** beside the member count, type the exact project name and select **Delete permanently**. Only project admins see this action. The project creator is an admin by default.

**Deletion is permanent for every member.** It removes the project, its tasks and subtasks, comments, activity, associated notifications, memberships and pending invitations. Other projects and user accounts are preserved. To leave a project without deleting it, ask a project admin to remove your membership.

## Run locally

Use Node.js 22.12 or newer and npm. From the repository root, run the following once.

```sh
npm ci --prefix server
npm ci --prefix client
node server/setup-local.cjs
```

The setup script creates a private `server/.env` with a random JWT signing secret. It refuses to overwrite an existing file. Keep this file out of Git.

Run each command in its own terminal from the repository root.

| Command | Service |
| --- | --- |
| `npm run db --prefix server` | Local MongoDB on 127.0.0.1:27027 |
| `npm run dev --prefix server` | Express API on port 5000 |
| `npm run dev --prefix client` | Vite at [localhost:5173](http://localhost:5173) |

The first database start downloads MongoDB. Data persists in `server/.local-db`. Vite proxies both `/api` and `/socket.io` to the local backend.

### Optional demo

For a separate local demo database, set `DATABASE_URL=mongodb://127.0.0.1:27027/taskify_demo` in `server/.env`, run `npm run seed --prefix server` and restart the API. Sign in with `admin@example.com` and `Demo@1234` unless you set `SEED_PASSWORD`. Restore `taskify_local` and restart the API to return to your personal data.

## Tests

| Command | Coverage |
| --- | --- |
| `npm test --prefix server` | API authorization, invitations, notification privacy, project cleanup and database diagnostics |
| `npm run test:board --prefix server` | Production builds and headless Chrome checks using a disposable database |
| `npm run build --prefix client` | TypeScript checks and Vite production build |

The browser suite requires Chrome. It exercises all 20 directed status changes on each of three boards, cancellation, failed saves, touch input, signup, comments, notifications, the calendar and project deletion. No live accounts or email delivery are required.

## Architecture and hosting

| Directory | Stack | Deployment |
| --- | --- | --- |
| [client](client) | React, TypeScript, Vite, Tailwind CSS, dnd-kit | Vercel |
| [server](server) | Express, TypeScript, Mongoose, Socket.IO | Render and MongoDB Atlas |

The client reads `VITE_API_URL` at build time. The server reads `DATABASE_URL`, `JWT_SECRET` and `CLIENT_ORIGINS` at startup. Optional Resend credentials belong only on the server. See the [deployment guide](DEPLOYMENT.md) and [server environment template](server/.env.example).
