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

## Prerequisites

- **Node.js** v18+
- **MongoDB** running locally on port `27017` or a MongoDB Atlas cluster (set `DATABASE_URL` in `server/.env`)

---

## Setup & Run

### 1. Backend

```bash
cd server
npm install
cp .env.example .env   # then fill in DATABASE_URL and JWT_SECRET
npm run dev
```

Server runs on **http://localhost:5000**

### 2. Frontend

```bash
cd client
npm install
npm run dev
```

App runs on **http://localhost:5173**

The Vite dev server proxies all `/api` requests to the backend automatically.

---

## First-Time Use

1. Open **http://localhost:5173**
2. You'll be redirected to the **Login** page
3. Switch to **Register** tab and create an account (choose `Admin` role to create projects)
4. Once logged in, create **Projects** from the sidebar
5. Create **Tasks** using the "+ New Task" button or sidebar button

---

## Demo Data

Seed the database with a demo workspace (5 users, 3 projects, 20 tasks):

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

## Environment Variables

### Server (`server/.env`, see `server/.env.example`)

| Variable | Default (dev only) | Description |
|---|---|---|
| `PORT` | `5000` | Server port (Render sets this automatically) |
| `DATABASE_URL` | `mongodb://localhost:27017/taskify` | MongoDB connection string. **Required in production** |
| `JWT_SECRET` | dev-only fallback | JWT signing secret. **Required in production** |
| `JWT_EXPIRES_IN` | `7d` | Token expiry |
| `CLIENT_ORIGINS` | `http://localhost:5173,http://localhost:3000` | Comma-separated origins allowed by CORS and Socket.IO |
| `NODE_ENV` | `development` | Set to `production` on Render |

### Client (`client/.env`, see `client/.env.example`)

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API base URL incl. `/api`. Leave unset locally (Vite proxies `/api`) |
| `VITE_SOCKET_URL` | Optional. Defaults to the origin of `VITE_API_URL` |

`.env` files are git-ignored. Never commit real credentials.

---

## Deployment

### Backend: Render

The service is described in `render.yaml` (root dir `server`, build `npm ci --include=dev && npm run build`, start `npm start`, health check `/api/health`).

Set these environment variables on the Render service:

- `NODE_ENV=production`
- `DATABASE_URL` = your Atlas URI, including the database name (e.g. `.../taskify?retryWrites=true&w=majority`)
- `JWT_SECRET` = a long random string
- `CLIENT_ORIGINS=https://taskify-djmp.vercel.app`

In MongoDB Atlas, under **Network Access**, allow `0.0.0.0/0`. Render's free tier has no static outbound IPs.

### Frontend: Vercel

- Root directory: `client`, framework preset: Vite
- Environment variable: `VITE_API_URL=https://taskify-5btr.onrender.com/api`
- `client/vercel.json` rewrites all routes to `index.html` so deep links like `/login` work on refresh

Note: Render's free tier sleeps after inactivity, so the first request can take ~50s.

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
