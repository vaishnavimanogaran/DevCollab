# DevCollab

**Real-time team collaboration and task management.** DevCollab gives software teams a shared workspace for projects, Kanban tasks, comments, chat, notifications, and delivery analytics.

## Features

- JWT registration/login with bcryptjs password hashing, request validation, and rate-limited auth endpoints.
- Workspace-scoped Admin, Manager, and Developer roles; project/task permissions are enforced by the API.
- Workspace invitations by email or shareable link, with a pre-assigned role and single-use hashed invite token.
- Project CRUD and a five-column Kanban board with persisted ordering, optimistic drag-and-drop, and project progress.
- Task owners, reporters, priorities, labels, due dates, comments, mentions, activity history, and allowlisted attachments.
- Authenticated Socket.io rooms for live task changes, chat, presence, typing, and notification events.
- Notification inbox, workspace analytics, overdue/workload summaries, and debounced workspace search.
- Responsive product landing page, persisted dark mode, keyboard-accessible controls, and render-error recovery.

## Stack and architecture

- **Client:** React 18, Vite 5, React Router 6, Tailwind CSS 3, Axios, Context API, Recharts, `@hello-pangea/dnd`, Socket.io client.
- **Server:** Node.js ES modules, Express 4, Mongoose 9, MongoDB Atlas, Socket.io, JWT, bcryptjs.
- **Deployment:** Vercel static client; Render API; MongoDB Atlas database.

```mermaid
flowchart LR
  Browser[React 18 and Vite] -->|HTTPS REST /api/v1| Routes[Express routes and validation]
  Browser -->|JWT Socket.io| Rooms[Authenticated project rooms]
  Routes --> Controllers[Controllers]
  Controllers --> Services[Business services]
  Services --> Models[Mongoose models]
  Models --> Atlas[(MongoDB Atlas)]
  Rooms --> Services
  Services --> Events[Task, chat, activity and notification events]
  Events --> Browser
```

Server request flow is **routes → middleware/controllers → services → models**. Socket handlers use the same authentication and membership checks as REST routes.

## Data model

| Model          | Purpose                                                                                                            |
| -------------- | ------------------------------------------------------------------------------------------------------------------ |
| `User`         | Identity, email, password hash, avatar, and last login. Password is excluded from normal queries and JSON output.  |
| `Workspace`    | Team membership and the role assigned to each user in that workspace.                                              |
| `Invite`       | Role-bound, single-use invitations; only a SHA-256 token hash is stored.                                           |
| `Project`      | Workspace-scoped initiative with project members and a display color.                                              |
| `Task`         | Project work item, status/order, priority, assignee/reporter, labels, due date, subtasks, and attachment metadata. |
| `Comment`      | Task discussion and resolved @mentions.                                                                            |
| `Message`      | Project chat messages and mentions.                                                                                |
| `Activity`     | Workspace/project/task activity timeline.                                                                          |
| `Notification` | Per-user notification and read state.                                                                              |

Important indexes include `Task(project, status, order)`, `Task(assignee, dueDate)`, `Notification(user, isRead, createdAt)`, `Comment(task, createdAt)`, and `Message(project, createdAt)`.

## Windows development setup

Use the short path `C:\dev\devcollab` (avoid running the project from Downloads). Install Node.js 26 and verify it in PowerShell:

```powershell
node --version
# v26.x
```

Create a MongoDB Atlas database and database user first; see [MongoDB Atlas setup](#mongodb-atlas). Then use two PowerShell terminals:

```powershell
Set-Location C:\dev\devcollab\server
Copy-Item .env.example .env
# Edit .env and set MONGODB_URI and a strong JWT_SECRET.
npm ci
npm run dev
```

```powershell
Set-Location C:\dev\devcollab\client
Copy-Item .env.example .env
npm ci
npm run dev
```

Open `http://localhost:5173`; the API health endpoint is `http://localhost:5000/api/v1/health`. Keep `MAX_UPLOAD_MB` in `server/.env` and `VITE_MAX_UPLOAD_MB` in `client/.env` equal. The Vite development proxy forwards API and Socket.io traffic to port 5000.

### MongoDB Atlas

1. Create a cluster and database user in [MongoDB Atlas](https://cloud.mongodb.com).
2. Add your development IP address under Network Access. Avoid `0.0.0.0/0` outside isolated development.
3. Copy the Atlas driver URI into `server/.env` as `MONGODB_URI`; URL-encode special characters in the password and include a database name such as `/devcollab`.
4. Never commit `.env` files or place Atlas credentials in client variables.

### Windows native-binary policy

The client uses Vite 5 and the `rollup` override in `client/package.json`:

```json
"overrides": { "rollup": "npm:@rollup/wasm-node" }
```

This makes Rollup use WebAssembly instead of a blocked native binary. If the machine also blocks esbuild, add `"esbuild": "npm:esbuild-wasm"` to the overrides, then run `npm install` in `client` to update its lockfile. Do not copy native `.node` or `.exe` binaries into `node_modules`. Server dependencies use JavaScript implementations, including `bcryptjs`; the Jest test setup uses Jest 29 and Supertest without a database server.

## Demo data and reviewer walkthrough

Set up a dedicated Atlas development database in `server/.env`, then seed it from PowerShell:

```powershell
Set-Location C:\dev\devcollab\server
$env:NODE_ENV = "development"
npm run seed
```

The seed is idempotent: it upserts four demo accounts, one workspace, two projects, 30 tasks, comments, and activity. It resets the demo account passwords when rerun and refuses to execute with `NODE_ENV=production`. Use a dedicated demo database and change these credentials before exposing the deployment publicly. Set `DEMO_PASSWORD` before `npm run seed` if you want a different shared password; the script prints the active credentials.

| Role      | Email                    |
| --------- | ------------------------ |
| Admin     | `admin@devcollab.demo`   |
| Manager   | `manager@devcollab.demo` |
| Developer | `sam@devcollab.demo`     |
| Developer | `taylor@devcollab.demo`  |

Default demo password: **`DevCollabDemo2026!`**.

See [DEMO.md](./DEMO.md) for a two-browser review script.

## API reference

All JSON endpoints are under `/api/v1`. Success responses use `{ "success": true, "message": "...", "data": ... }`; errors use `{ "success": false, "message": "...", "details": [...] }` where applicable.

| Method                   | Route                                                                    | Access                                                                                     | Purpose                                                                       |
| ------------------------ | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| `GET`                    | `/health`                                                                | Public                                                                                     | API, Node, and database status.                                               |
| `POST`                   | `/auth/register`                                                         | Public; rate limited                                                                       | Create an account and return a JWT.                                           |
| `POST`                   | `/auth/login`                                                            | Public; rate limited                                                                       | Sign in; wrong email/password share one error.                                |
| `GET`                    | `/auth/me`                                                               | Authenticated                                                                              | Restore the current user session.                                             |
| `POST`                   | `/auth/logout`                                                           | Authenticated                                                                              | Acknowledge stateless JWT logout; client discards its token.                  |
| `GET`, `POST`            | `/workspaces`                                                            | Authenticated                                                                              | List the caller's workspaces or create one (creator becomes Admin).           |
| `GET`                    | `/workspaces/:workspaceId`                                               | Workspace member                                                                           | Get workspace details and caller role.                                        |
| `PATCH`, `DELETE`        | `/workspaces/:workspaceId`                                               | Admin                                                                                      | Rename or delete a workspace.                                                 |
| `GET`                    | `/workspaces/:workspaceId/members`                                       | Workspace member                                                                           | List workspace members and roles.                                             |
| `PATCH`, `DELETE`        | `/workspaces/:workspaceId/members/:userId`                               | Admin                                                                                      | Change a member's role or remove them; last Admin is protected.               |
| `GET`, `POST`            | `/workspaces/:workspaceId/invites`                                       | Admin                                                                                      | List pending invites or create an invite with a role.                         |
| `DELETE`                 | `/workspaces/:workspaceId/invites/:inviteId`                             | Admin                                                                                      | Revoke a pending invite.                                                      |
| `GET`                    | `/invites/:token`                                                        | Public                                                                                     | Preview a valid invite.                                                       |
| `POST`                   | `/invites/:token/accept`                                                 | Authenticated                                                                              | Accept an invite for the signed-in user.                                      |
| `GET`, `POST`            | `/workspaces/:workspaceId/projects`                                      | Workspace member / Admin or Manager                                                        | List accessible projects or create a project.                                 |
| `GET`, `PATCH`, `DELETE` | `/workspaces/:workspaceId/projects/:projectId`                           | Project member / Admin or Manager / Admin                                                  | Read, update, or delete a project.                                            |
| `GET`, `POST`            | `/workspaces/:workspaceId/projects/:projectId/tasks`                     | Project member / Admin or Manager                                                          | List accessible tasks or create a task.                                       |
| `GET`, `PATCH`, `DELETE` | `/workspaces/:workspaceId/projects/:projectId/tasks/:taskId`             | Project member; Developers are assignment/status limited; only Admin or Manager can delete | Read, update, or delete a task.                                               |
| `POST`                   | `/workspaces/:workspaceId/projects/:projectId/tasks/:taskId/move`        | Project member; Developer only own tasks                                                   | Move/reorder tasks with persisted ordering.                                   |
| `GET`, `POST`            | `/workspaces/:workspaceId/projects/:projectId/tasks/:taskId/comments`    | Authorized task member                                                                     | Read or add comments; @mentions can notify teammates.                         |
| `POST`                   | `/workspaces/:workspaceId/projects/:projectId/tasks/:taskId/attachments` | Authorized task member                                                                     | Upload one allowlisted attachment to the configured storage provider.          |
| `GET`, `POST`            | `/workspaces/:workspaceId/projects/:projectId/messages`                  | Project member                                                                             | Read or send project chat messages.                                           |
| `GET`                    | `/workspaces/:workspaceId/projects/:projectId/activity`                  | Project member                                                                             | Read project activity; Developer results are limited to assigned tasks.       |
| `GET`                    | `/workspaces/:workspaceId/analytics`                                     | Admin or Manager                                                                           | Workspace-wide summary, charts, workload, overdue tasks, and recent activity. |
| `GET`                    | `/workspaces/:workspaceId/search?q=...`                                  | Workspace member                                                                           | Search accessible projects and tasks; query length is 2–80 characters.        |
| `GET`                    | `/notifications`                                                         | Authenticated                                                                              | List notifications and unread count.                                          |
| `PATCH`                  | `/notifications/:notificationId/read`                                    | Notification owner                                                                         | Mark one notification as read.                                                |
| `PATCH`                  | `/notifications/read-all`                                                | Authenticated                                                                              | Mark all caller notifications as read.                                        |
| `GET`                    | `/uploads/:generatedFilename`                                            | Workspace member; Developer must be assigned to task                                       | Authenticated attachment download.                                            |

### Socket.io events

Sockets authenticate with the same JWT via `handshake.auth.token`. Clients join project rooms only after workspace and project access is checked. Events include `task:created`, `task:updated`, `task:moved`, `task:deleted`, `comment:added`, `activity:new`, `typing:start`, `typing:stop`, `user:online`, `user:offline`, `notification:new`, and `chat:message`. Task/comment events broadcast identifiers; clients retrieve details through authorized REST endpoints.

## Tests

The API tests use Jest 29 and Supertest. They cover health, registration validation/response, login error shape, and authentication guards without requiring Atlas or local MongoDB:

```powershell
Set-Location C:\dev\devcollab\server
npm test
npm run lint
```

The test command enables Jest's Node ESM VM modules. Run the server lint, client lint, and Vite production build before deployment:

```powershell
Set-Location C:\dev\devcollab\client
npm run lint
npm run build
```

## Deployment

### Render API

1. Push the repository to a Git provider and create a Render Blueprint from the root `render.yaml` (or create a Node web service with root directory `server`).
2. Set `MONGODB_URI` to the production Atlas database and `CLIENT_URL` to the exact deployed Vercel origin. Render generates `JWT_SECRET` from the blueprint; rotate it deliberately because rotation invalidates active sessions.
3. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in Render's environment settings.
4. The blueprint selects Cloudinary storage, so no Render disk is needed. Wait for `/api/v1/health` to report `database: "connected"`.

### Vercel client

1. Import the repository and set the Vercel project root directory to `client`.
2. The included `client/vercel.json` builds Vite and rewrites client-side routes to `index.html`.
3. Set `VITE_API_URL` to `https://<your-render-service>.onrender.com/api/v1`, `VITE_SOCKET_URL` to `https://<your-render-service>.onrender.com`, and `VITE_MAX_UPLOAD_MB` to the same limit as Render's `MAX_UPLOAD_MB`.
4. Add the exact Vercel origin to Render's `CLIENT_URL`, redeploy the API, and test registration, login, a project board, Socket.io, and an attachment upload/download.

Set `STORAGE_DRIVER=cloud` and configure the three Cloudinary credentials to persist attachments outside the server filesystem. Local development continues to use `STORAGE_DRIVER=local` unless switched to cloud mode. Uploads use in-memory buffering and the same authenticated download authorization checks in either mode.

## Design decisions

- **RBAC:** roles are stored on `Workspace.members`, not in JWT claims. Each request resolves the user's current workspace role server-side; client-side button visibility is only a UX aid.
- **JWT:** seven-day bearer tokens are reused for REST and Socket.io. The client stores the token in localStorage; this is convenient across Vercel/Render origins, with the XSS exposure trade-off mitigated by React escaping, Helmet, and input validation.
- **Password security:** bcryptjs hashes passwords; credential failures are indistinguishable and unknown-email comparison performs a dummy hash check.
- **Invites:** store only a SHA-256 token hash, expire after seven days, bind optional email, and claim atomically once.
- **Realtime:** persistence happens before events are emitted. Room joins and file downloads re-check membership/role; former project members are removed from rooms when access changes.
- **Ordering and access:** task order is validated and persisted by the API. Developers see and update only their assigned tasks; managers/admins manage project work.
- **Uploads:** Multer memory storage streams uploads to Cloudinary in cloud mode; local mode remains available for development. `MAX_UPLOAD_MB` and a MIME/extension allowlist constrain uploads.
