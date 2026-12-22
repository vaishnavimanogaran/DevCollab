# DevCollab: Real-Time Team Collaboration and Task Management

DevCollab lets software teams plan, assign, discuss and track work in real time. It is a simplified Trello + Jira + Slack: when one person moves a task or posts a comment, everyone else sees it instantly, with no refresh.

## Live demo

- **App:** https://dev-collab-bay.vercel.app
- **API:** https://devcollab-tzho.onrender.com

The API runs on Render's free tier, so the first request after a period of inactivity can take 30 to 60 seconds while the server wakes up.

**Demo accounts:** see [Demo credentials](#demo-credentials).

## Features

- **Authentication:** register, login, logout, JWT sessions (7 days), bcryptjs password hashing, identical error for wrong email or password, rate limiting on auth routes, frontend and backend validation, session restore on refresh
- **Workspaces and RBAC:** create and switch workspaces, invite by link with a pre-assigned role, per-workspace roles (Admin, Manager, Developer), member management page
- **Projects:** create, edit and delete projects, project members, progress bar
- **Kanban board:** Backlog, To Do, In Progress, In Review, Done, with drag-and-drop, optimistic updates and persisted order
- **Tasks:** title, description, status, priority, assignee, reporter, labels, due date, subtasks, detail modal with comments, @mentions and activity history
- **Real-time (Socket.io):** live task create, update, move and delete, new comments, typing indicators, online users, live notifications, project chat
- **Notifications:** on assignment, mention, status change and due-soon, with an unread bell, dropdown, mark read and mark all read
- **Dashboard and analytics:** summary cards, tasks by status, completed per week, workload per member, overdue list, recent activity (MongoDB aggregation)
- **Search and filters:** by assignee, priority, label and due date, plus debounced global search
- **Profile and settings:** update name and avatar, change password, persisted dark mode
- **Landing page**, responsive layout, loading skeletons, empty states, toasts and confirmation modals

## Tech stack

| Layer | Technology |
|---|---|
| Database | MongoDB Atlas, Mongoose |
| Backend | Node.js, Express, Socket.io, jsonwebtoken, bcryptjs, helmet, cors, express-rate-limit, express-validator, morgan |
| Frontend | React 18, Vite 5, React Router v6, Tailwind CSS v3, Axios, Context API, @hello-pangea/dnd, Recharts, socket.io-client, react-hot-toast, lucide-react |
| Language | JavaScript (ES modules) |
| Deployment | Vercel (client), Render (server), MongoDB Atlas (database) |

## Architecture

```mermaid
flowchart LR
  subgraph Client [React + Vite on Vercel]
    UI[Pages and components]
    CTX[Auth and Workspace context]
    SVC[Axios services]
    UI --> CTX --> SVC
  end
  subgraph Server [Express API on Render]
    R[Routes] --> V[Validation and sanitize]
    V --> A[verifyToken]
    A --> W[authorizeWorkspaceRoles]
    W --> C[Controllers] --> S[Services] --> M[Mongoose models]
    IO[Socket.io rooms per project]
  end
  DB[(MongoDB Atlas)]
  SVC -- REST /api/v1 + Bearer JWT --> R
  UI <-. WebSocket, JWT-authenticated .-> IO
  M --> DB
```

The server is layered `routes -> controllers -> services -> models`. Controllers stay thin and business rules live in services.

## Roles and permissions

Roles are stored per workspace in `Workspace.members[{ user, role }]`, so one user can be Admin in one workspace and Developer in another.

| Capability | Admin | Manager | Developer |
|---|:---:|:---:|:---:|
| View workspace, projects and members | Yes | Yes | Yes |
| Update status of own tasks, comment, chat | Yes | Yes | Yes |
| Create projects and tasks | Yes | Yes | No |
| Assign tasks, set priority and deadlines | Yes | Yes | No |
| View analytics | Yes | Yes | No |
| Invite or remove members, change roles | Yes | No | No |
| Delete projects or the workspace | Yes | No | No |

Hiding buttons in React is only UX. Every rule is enforced by backend middleware (`verifyToken`, `authorizeWorkspaceRoles`).

## API overview

Base path: `/api/v1`. Responses use `{ success, message, data, meta? }`.

| Area | Routes |
|---|---|
| Auth | register, login, logout, current user |
| Workspaces | CRUD, members, roles, invites (create, preview, accept, revoke) |
| Projects | CRUD and project members, per workspace |
| Tasks | CRUD, move and reorder |
| Comments | add and list per task |
| Notifications | list, mark read, mark all read |
| Analytics | status breakdown, weekly completion, workload, overdue |
| Activity | workspace and task activity |
| Search | debounced global search |
| Chat | project messages |

**Socket events:** `task:created`, `task:updated`, `task:moved`, `task:deleted`, `comment:added`, `typing:start`, `typing:stop`, `user:online`, `user:offline`, `notification:new`, `chat:message`.

## Getting started

### Prerequisites
- Node.js 22 or newer (developed on Node 26, Windows 11)
- A free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster

### 1. Clone

```bash
git clone https://github.com/<your-username>/devcollab.git
cd devcollab
```

### 2. Configure environment

Copy `server/.env.example` to `server/.env`:

| Variable | Description |
|---|---|
| `MONGODB_URI` | Atlas connection string, with `/devcollab` before the `?` |
| `JWT_SECRET` | Long random string |
| `JWT_EXPIRES_IN` | Defaults to `7d` |
| `CLIENT_URL` | Comma-separated allowed origins, e.g. `http://localhost:5173` |
| `PORT` | Defaults to `5000` |

Copy `client/.env.example` to `client/.env`:

| Variable | Description |
|---|---|
| `VITE_API_URL` | `/api/v1` in development (Vite proxy) |
| `VITE_SOCKET_URL` | Empty in development; the API origin in production |

### 3. Run

```bash
# terminal 1
cd server
npm install
npm run dev        # http://localhost:5000/api/v1/health

# terminal 2
cd client
npm install
npm run dev        # http://localhost:5173
```

### 4. Seed demo data (optional)

```bash
cd server
npm run seed
```

This creates a demo workspace with an Admin, a Manager, two Developers, two projects, sample tasks, comments and activity.

### MongoDB Atlas checklist
1. Create a free M0 cluster.
2. Database Access: create a user with a password.
3. Network Access: allow your IP (`0.0.0.0/0` for development only).
4. Connect, then Drivers: copy the connection string into `MONGODB_URI`.

## Demo credentials

| Role | Email | Password |
|---|---|---|
| Admin | _fill in_ | _fill in_ |
| Manager | _fill in_ | _fill in_ |
| Developer | _fill in_ | _fill in_ |

## Try it in two minutes

1. Open the live app in **two browser windows** and sign in as the Admin in one and a Developer in the other.
2. Open the same project in both. Drag a task to another column in the first window and watch it move in the second.
3. Post a comment with an @mention and check the notification bell in the other window.
4. As the Developer, try to drag a task assigned to someone else, or open the Members page. Both are blocked, in the UI and by the API.

## Windows notes: blocked native binaries

On machines with an Application Control policy that blocks `.node` and `.exe` files in `node_modules`, this project avoids native dependencies:

- `bcryptjs` instead of `bcrypt`
- `node --watch` instead of nodemon
- Tailwind CSS v3.4 (v4 uses native binaries)
- Vite 5 with Rollup running as WebAssembly, using this override in `client/package.json`:

```json
"overrides": { "rollup": "npm:@rollup/wasm-node" }
```

If esbuild is also blocked:

```json
"overrides": { "rollup": "npm:@rollup/wasm-node", "esbuild": "npm:esbuild-wasm" }
```

Then delete `node_modules` and `package-lock.json` and run `npm install` again.

## Deployment

- **Database:** MongoDB Atlas. Allow the Render server's outbound access in Network Access.
- **Server (Render):** root directory `server`, build command `npm install`, start command `npm start`. Set `MONGODB_URI`, `JWT_SECRET`, `NODE_ENV=production` and `CLIENT_URL` (your Vercel URL).
- **Client (Vercel):** root directory `client`, framework preset Vite. Set `VITE_API_URL` to `<render-url>/api/v1` and `VITE_SOCKET_URL` to the Render URL. Add a rewrite so all routes serve `index.html` (single-page app).

## Project structure

```
devcollab/
  client/
    src/  components  pages  layouts  context  hooks  services  utils  routes
  server/
    src/  config  models  controllers  routes  middleware  services  sockets  utils
```

## Design decisions

**RBAC.** Roles live on the workspace, not the user. The JWT carries only the user id; on every protected route `verifyToken` authenticates and `authorizeWorkspaceRoles(...roles)` loads the workspace and checks the caller's role in that specific workspace. Non-members receive 404 so workspace existence is not leaked.

**JWT.** A 7-day bearer token restored through `/auth/me` on refresh. Bearer tokens were chosen over cookies because the client (Vercel) and API (Render) are on different origins, and Socket.io reuses the same token. The trade-off is that localStorage is readable by XSS, mitigated by Helmet, React output escaping and input sanitization.

**Real-time.** Socket connections are authenticated with the same JWT and each project has its own room, so events only reach people who belong to that project. The REST API stays the source of truth: the server saves first, then broadcasts.

**Invites.** The raw token appears only in the link and only its SHA-256 hash is stored. Invites are single-use, expire after 7 days and are claimed atomically.

**Safety rails.** A workspace always keeps at least one Admin. Login uses a dummy hash comparison for unknown emails so response time does not reveal which accounts exist.

## Future improvements

- File attachments on tasks (with cloud storage such as S3 or Cloudinary)
- Email delivery for invites and due-date reminders
- Per-user notification preferences
