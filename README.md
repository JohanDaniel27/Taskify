# Taskify — Full-Stack Task Management App

A Kanban-style project management app built with React + TypeScript (frontend) and Node.js + Express + MongoDB (backend).

---

## Project Structure

```
taskify/
├── client/     # React + Vite frontend
└── server/     # Node.js + Express + MongoDB backend
```

---

## Local development

Use Node.js 22.12+ and npm. Run these commands from the repository root.

```sh
npm ci --prefix server
npm ci --prefix client
node server/setup-local.cjs
npm run db --prefix server
```

The database command downloads MongoDB on first use and listens on 127.0.0.1:27027.
Data persists in server/.local-db. Keep this terminal running. In two more terminals run
`npm run dev --prefix server` and `npm run dev --prefix client`.
Open http://localhost:5173. Vite proxies API and Socket.IO traffic to port 5000.

## Deployment configuration

Set DATABASE_URL to a fresh MongoDB database you control. Generate a separate random
JWT_SECRET for production and set NODE_ENV=production and CLIENT_ORIGINS to the exact
frontend origin (comma-separated for multiple origins). Set VITE_API_URL at client
build time to the public backend URL ending in /api. Never put secrets in VITE_ variables.
The local database command is only for development.

## First-Time Use

1. Open **http://localhost:5173**
2. You'll be redirected to the **Login** page
3. Switch to **Register** tab and create an account
4. Once logged in, create **Projects** from the sidebar
5. Create **Tasks** using the "+ New Task" button or sidebar button

---

## Demo Data

Set DATABASE_URL in server/.env to `mongodb://127.0.0.1:27027/taskify_demo` and restart the API for demo mode. Restore taskify_local to return to personal data. Seed the demo database with a demo workspace (5 users, 3 projects, 20 tasks):

```bash
cd server
npm run seed            # skips if demo data already exists
npm run seed -- --reset # wipe and re-create demo data only
```

| Name | Email | Role |
|---|---|---|
| Alex Morgan | admin@example.com | admin (all projects) |
| Priya Sharma | priya@example.com | member |
| Rahul Verma | rahul@example.com | member |
| Sara Lee | sara@example.com | member |
| David Kim | david@example.com | member |

All demo accounts use the password `Demo@1234` (override with the `SEED_PASSWORD` env var when seeding).

---

## Features

- **Authentication** — JWT-based login/register with protected routes
- **Kanban Board** — Drag & drop tasks across status columns (Backlog → Done)
- **Projects** — Create and manage projects; each project has its own board
- **Members** — View all workspace members
- **My Tasks** — See tasks assigned to you across all projects
- **Real-time** — Socket.IO events emitted on task create/update/delete (ready for real-time clients)

---

## API Endpoints

### Auth
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | No | Register new user |
| POST | `/api/auth/login` | No | Login |
| GET | `/api/auth/me` | Yes | Get current user |

### Tasks
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/tasks` | Yes | List all tasks (optional `?projectId=`) |
| GET | `/api/tasks/:id` | Yes | Get task |
| POST | `/api/tasks` | Yes | Create task |
| PUT | `/api/tasks/:id` | Yes | Update task |
| DELETE | `/api/tasks/:id` | Yes | Delete task |

### Projects
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/projects` | Yes | List projects |
| GET | `/api/projects/:id` | Yes | Get project |
| POST | `/api/projects` | Admin | Create project |
| PUT | `/api/projects/:id` | Admin | Update project |
| DELETE | `/api/projects/:id` | Admin | Delete project |

### Members
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/members` | Yes | List members |
| GET | `/api/members/:id` | Yes | Get member |
| PUT | `/api/members/:id` | Admin | Update member |
| DELETE | `/api/members/:id` | Admin | Delete member |

### Workspaces
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/workspaces` | Yes | List workspaces |
| POST | `/api/workspaces` | Admin | Create workspace |

## Board regression test

With Chrome installed and dependencies installed in both directories, run
`npm run test:board --prefix server` from the repository root. The suite builds both
apps, starts a temporary MongoDB instance and a loopback server, and runs Chrome
headlessly. It checks every directed transition on the three boards, persisted
status after reload, cancellation, rollback, retry and an emulated touch drag.

See [Deployment and invitations](DEPLOYMENT.md) for hosting, email configuration and verification.
