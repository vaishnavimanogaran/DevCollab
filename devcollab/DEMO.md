# DevCollab reviewer demo

This 8–10 minute walkthrough demonstrates real-time collaboration and server-enforced role differences in two independent browser sessions.

## 1. Prepare the demo

1. Follow the [Windows setup](./README.md#windows-development-setup) and configure `server/.env` to use a dedicated Atlas development database.
2. From `server`, run `npm run seed`. The script prints the active demo credentials; the default password is `DevCollabDemo2026!`.
3. Start the server with `npm run dev`, then start the client with `npm run dev` from a second terminal.
4. Open two browser windows (or one regular and one private window) at `http://localhost:5173`.

Use the **Admin** account in Window A:

- `admin@devcollab.demo`
- `DevCollabDemo2026!`

Use the **Sam Rivera Developer** account in Window B:

- `sam@devcollab.demo`
- `DevCollabDemo2026!`

Both accounts are project members of the seeded projects. The sample task **Create responsive header** in **Website Refresh** is assigned to Sam.

## 2. Show live task updates

1. In both windows, open **Website Refresh**.
2. In Window A, create a task named **Live demo check-in**, assign it to Sam, and save it.
3. Show the task appearing in Sam's board in Window B. The client refreshes authorized task data after receiving the project-room task event.
4. In Window B, move **Create responsive header** to another status. In Window A, show the updated status arrive without refreshing.
5. Open that task in both windows and add a comment from each account. New comments and activity appear in the shared project context.

## 3. Show chat and notifications

1. Open project chat in both windows and send a short message from the Developer window.
2. In the Admin window, show the message arrive live and open the notification bell.
3. Use a comment mention such as `@Alex Morgan` to demonstrate the mention notification.

## 4. Show role permissions

- The Developer sees only tasks assigned to Sam and can change status on those tasks.
- The Developer does not get task-management controls for creating, assigning, or deleting work. These restrictions are enforced by the API, not only hidden in React.
- Open `/app/dashboard` as Admin to show workspace-wide analytics. Sign in as Manager to see the same analytics permission; a Developer gets the limited dashboard experience.
- If demonstrating direct API access, use the Developer's own bearer token: requesting an unassigned task returns not-found, and requesting workspace analytics is forbidden.

## 5. Optional attachment check

Open an assigned task as Sam, attach a small `.txt` or `.png` file, then download it. Try an unsupported extension to show the upload allowlist. On Render, verify the persistent disk is mounted before relying on uploaded files.

## Reset and safety

The seed is idempotent and resets the four demo account passwords when rerun. Use a dedicated demo database only; never use these well-known demo credentials for real users or a production workspace. Rerunning the seed does not delete unrelated workspaces or data.
