import { useEffect, useState } from 'react';
import {
  Link,
  NavLink,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import {
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Logo from '../components/Logo.jsx';
import NotificationBell from '../components/NotificationBell.jsx';
import GlobalSearch from '../components/GlobalSearch.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import RoleBadge from '../components/RoleBadge.jsx';
import { FullPageSpinner } from '../components/Spinner.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useWorkspace } from '../hooks/useWorkspace.js';
import { ROLES } from '../utils/constants.js';

const linkClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive
      ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300'
      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
  }`;

export default function AppLayout() {
  const { user, logout } = useAuth();
  const { workspaces, current, role, loading, switchWorkspace } = useWorkspace();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => setOpen(false), [location.pathname]);

  if (loading) return <FullPageSpinner label="Loading workspaces..." />;
  // Onboarding: a user with no workspace must create one first
  if (workspaces.length === 0 && location.pathname !== '/app/workspaces/new') {
    return <Navigate to="/app/workspaces/new" replace />;
  }

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      toast.error(
        error.userMessage ||
          'Could not reach the server. Your local session was cleared.',
      );
    } finally {
      navigate('/login', { replace: true });
    }
  };

  const sidebar = (
    <nav className="flex h-full flex-col gap-1 p-4" aria-label="Main navigation">
      <Link to="/app" className="mb-6 px-2">
        <Logo />
      </Link>
      {current && (
        <>
          <NavLink to="/app/dashboard" className={linkClass}>
            <LayoutDashboard className="h-4 w-4" /> Dashboard
          </NavLink>
          <NavLink to="/app/projects" className={linkClass}>
            <FolderKanban className="h-4 w-4" /> Projects
          </NavLink>
          {role === ROLES.ADMIN && (
            <NavLink to="/app/members" className={linkClass}>
              <Users className="h-4 w-4" /> Members
            </NavLink>
          )}
        </>
      )}
      <Link
        to="/app/workspaces/new"
        className="mt-auto flex items-center gap-2 px-3 py-2 text-sm text-slate-500 hover:text-brand-600"
      >
        <Plus className="h-4 w-4" /> New workspace
      </Link>
    </nav>
  );

  return (
    <div className="min-h-screen lg:flex">
      <aside className="hidden w-60 shrink-0 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:block">
        {sidebar}
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-900/50"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative h-full w-64 bg-white dark:bg-slate-900">
            {sidebar}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-slate-200 bg-white/90 px-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90 sm:gap-3 sm:px-4">
          <button
            type="button"
            className="icon-button lg:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-label="Toggle menu"
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          {current && (
            <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
              <label htmlFor="ws-switch" className="sr-only">
                Switch workspace
              </label>
              <select
                id="ws-switch"
                className="input !w-auto max-w-[7rem] py-1.5 sm:max-w-[11rem]"
                value={current._id}
                onChange={(e) => switchWorkspace(e.target.value)}
              >
                {workspaces.map((w) => (
                  <option key={w._id} value={w._id}>
                    {w.name}
                  </option>
                ))}
              </select>
              <span className="hidden sm:inline-flex">
                <RoleBadge role={role} />
              </span>
            </div>
          )}

          <GlobalSearch />

          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-3">
            <NotificationBell />
            <ThemeToggle />
            <span className="hidden text-sm text-slate-600 dark:text-slate-400 sm:inline">
              {user?.name}
            </span>
            <span
              className="hidden h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-sm font-semibold text-white sm:flex"
              aria-hidden="true"
            >
              {user?.name?.[0]?.toUpperCase()}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="btn-secondary !px-3 !py-1.5"
              aria-label="Log out"
            >
              <LogOut className="h-4 w-4" />{' '}
              <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
