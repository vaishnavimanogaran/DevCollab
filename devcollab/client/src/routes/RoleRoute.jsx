import { Outlet } from 'react-router-dom';
import { useWorkspace } from '../hooks/useWorkspace.js';
import { FullPageSpinner } from '../components/Spinner.jsx';
import Forbidden from '../pages/Forbidden.jsx';

// UX guard only. The backend's authorizeWorkspaceRoles middleware is the real enforcement.
export default function RoleRoute({ roles }) {
  const { role, loading } = useWorkspace();
  if (loading) return <FullPageSpinner />;
  if (!role || !roles.includes(role)) return <Forbidden />;
  return <Outlet />;
}
