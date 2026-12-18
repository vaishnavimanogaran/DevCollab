import { ROLE_STYLES } from '../utils/constants.js';

export default function RoleBadge({ role }) {
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${ROLE_STYLES[role] || ''}`}>
      {role}
    </span>
  );
}
