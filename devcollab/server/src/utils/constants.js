export const ROLES = Object.freeze({
  ADMIN: 'Admin',
  MANAGER: 'Manager',
  DEVELOPER: 'Developer',
});
export const ROLE_LIST = Object.values(ROLES);
export const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
