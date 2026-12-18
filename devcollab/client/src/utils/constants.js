export const ROLES = { ADMIN: 'Admin', MANAGER: 'Manager', DEVELOPER: 'Developer' };
export const ROLE_LIST = Object.values(ROLES);

export const ROLE_STYLES = {
  Admin: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
  Manager: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
  Developer: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
};

const { ADMIN, MANAGER, DEVELOPER } = ROLES;
const ALL = [ADMIN, MANAGER, DEVELOPER];

// Mirrors backend rules. Used for UX only - the server enforces every one of these.
export const PERMISSIONS = [
  { label: 'View workspace, projects and members', roles: ALL },
  { label: 'Update status of own tasks, comment, chat', roles: ALL },
  { label: 'Create projects and tasks', roles: [ADMIN, MANAGER] },
  { label: 'Assign tasks, set priority and deadlines', roles: [ADMIN, MANAGER] },
  { label: 'View analytics', roles: [ADMIN, MANAGER] },
  { label: 'Invite or remove members, change roles', roles: [ADMIN] },
  { label: 'Delete projects or the workspace', roles: [ADMIN] },
];
