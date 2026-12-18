import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Activity as ActivityIcon,
  ArrowRight,
  CircleAlert,
  CircleCheck,
  Clock3,
  FolderKanban,
  ListTodo,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { FullPageSpinner } from '../components/Spinner.jsx';
import RoleBadge from '../components/RoleBadge.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useWorkspace } from '../hooks/useWorkspace.js';
import { ROLES } from '../utils/constants.js';
import * as analyticsService from '../services/analytics.service.js';

const STATUS_COLORS = {
  Backlog: '#94a3b8',
  'To Do': '#0ea5e9',
  'In Progress': '#f59e0b',
  'In Review': '#8b5cf6',
  Done: '#10b981',
};
const initials = (name = '') =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
const relativeTime = (date) => {
  const hours = Math.max(
    0,
    Math.floor((Date.now() - new Date(date).getTime()) / 3600000),
  );
  if (hours < 1) return 'just now';
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
};

function SummaryCard({ label, value, note, icon: Icon, tone }) {
  return (
    <article className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight">{value}</p>
          <p className="mt-1 text-xs text-slate-500">{note}</p>
        </div>
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}>
          <Icon className="h-5 w-5" />
        </span>
      </div>
    </article>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { current, role } = useWorkspace();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const canView = role === ROLES.ADMIN || role === ROLES.MANAGER;

  useEffect(() => {
    if (!current || !canView) {
      setLoading(false);
      setAnalytics(null);
      return undefined;
    }
    let active = true;
    setLoading(true);
    analyticsService
      .getWorkspaceAnalytics(current._id)
      .then((result) => {
        if (active) setAnalytics(result);
      })
      .catch((error) =>
        toast.error(error.userMessage || 'Could not load workspace analytics.'),
      )
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [current, canView]);

  if (!current) return null;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">
            Welcome back, {user.name.split(' ')[0]}
          </h1>
          <p className="mt-1 flex items-center gap-2 text-sm text-slate-500">
            {current.name} · <RoleBadge role={role} /> · {current.memberCount} member
            {current.memberCount === 1 ? '' : 's'}
          </p>
        </div>
        <Link to="/app/projects" className="btn-primary">
          View projects <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {!canView ? (
        <section className="card flex flex-col items-center p-8 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
            <FolderKanban className="h-6 w-6" />
          </span>
          <h2 className="mt-4 font-semibold">Your work, at a glance</h2>
          <p className="mt-1 max-w-md text-sm text-slate-500">
            Open your projects to see assigned work and collaborate with your team.
            Workspace-wide analytics are available to Admins and Managers.
          </p>
          <Link to="/app/projects" className="btn-primary mt-5">
            Browse projects <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      ) : loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <div
              key={item}
              className="card h-28 animate-pulse bg-slate-100 dark:bg-slate-800"
            />
          ))}
        </div>
      ) : analytics ? (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              label="Total tasks"
              value={analytics.summary.total}
              note="Across all workspace projects"
              icon={ListTodo}
              tone="bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300"
            />
            <SummaryCard
              label="Completed"
              value={analytics.summary.completed}
              note={`${analytics.summary.total ? Math.round((analytics.summary.completed / analytics.summary.total) * 100) : 0}% completion rate`}
              icon={CircleCheck}
              tone="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300"
            />
            <SummaryCard
              label="In progress"
              value={analytics.summary.inProgress}
              note="Currently being worked on"
              icon={Clock3}
              tone="bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300"
            />
            <SummaryCard
              label="Overdue"
              value={analytics.summary.overdue}
              note="Past due and not completed"
              icon={CircleAlert}
              tone="bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-300"
            />
          </section>

          <section className="grid gap-4 xl:grid-cols-2">
            <article className="card p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-semibold">Tasks by status</h2>
                  <p className="mt-1 text-xs text-slate-500">Current project workload</p>
                </div>
                <ListTodo className="h-5 w-5 text-slate-400" />
              </div>
              <div className="mt-3 h-64">
                {analytics.summary.total ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analytics.tasksByStatus}
                        dataKey="count"
                        nameKey="status"
                        innerRadius={58}
                        outerRadius={88}
                        paddingAngle={3}
                      >
                        {analytics.tasksByStatus.map((entry) => (
                          <Cell key={entry.status} fill={STATUS_COLORS[entry.status]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend
                        verticalAlign="bottom"
                        height={32}
                        wrapperStyle={{ fontSize: 11 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-slate-500">
                    No tasks to chart yet.
                  </div>
                )}
              </div>
            </article>
            <article className="card p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-semibold">Completed per week</h2>
                  <p className="mt-1 text-xs text-slate-500">Last eight weeks</p>
                </div>
                <TrendingUp className="h-5 w-5 text-slate-400" />
              </div>
              <div className="mt-3 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics.completedPerWeek}
                    margin={{ top: 8, right: 12, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#e2e8f0"
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip />
                    <Bar
                      dataKey="completed"
                      name="Completed"
                      fill="#4f46e5"
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>
          </section>

          <section className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
            <article className="card p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-semibold">Team workload</h2>
                  <p className="mt-1 text-xs text-slate-500">Open tasks by assignee</p>
                </div>
                <Users className="h-5 w-5 text-slate-400" />
              </div>
              <div className="mt-4 space-y-4">
                {analytics.workload.length ? (
                  analytics.workload.map((item) => (
                    <div key={item.user?._id} className="flex items-center gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-[10px] font-semibold text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
                        {initials(item.user?.name)}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">
                        {item.user?.name || 'Former member'}
                      </span>
                      <span className="text-xs text-slate-500">
                        {item.activeTasks} open
                      </span>
                      {item.overdueTasks > 0 && (
                        <span className="text-xs font-medium text-red-600">
                          {item.overdueTasks} overdue
                        </span>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="py-5 text-center text-sm text-slate-500">
                    No assigned open tasks.
                  </p>
                )}
              </div>
            </article>
            <article className="card p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-semibold">Overdue tasks</h2>
                  <p className="mt-1 text-xs text-slate-500">Needs attention</p>
                </div>
                <CircleAlert className="h-5 w-5 text-red-500" />
              </div>
              <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                {analytics.overdueTasks.length ? (
                  analytics.overdueTasks.map((task) => (
                    <Link
                      key={task._id}
                      to={`/app/projects/${task.project?._id}/board?task=${task._id}`}
                      className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium hover:text-brand-600">
                          {task.title}
                        </span>
                        <span className="mt-0.5 block text-xs text-slate-500">
                          {task.project?.name} · {task.assignee?.name || 'Unassigned'}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs text-red-600">
                        {new Date(task.dueDate).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          timeZone: 'UTC',
                        })}
                      </span>
                    </Link>
                  ))
                ) : (
                  <p className="py-5 text-center text-sm text-slate-500">
                    Nothing overdue. Nice work!
                  </p>
                )}
              </div>
            </article>
          </section>

          <section className="card p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-semibold">Recent activity</h2>
                <p className="mt-1 text-xs text-slate-500">Latest workspace updates</p>
              </div>
              <ActivityIcon className="h-5 w-5 text-slate-400" />
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {analytics.recentActivity.length ? (
                analytics.recentActivity.map((item) => (
                  <div
                    key={item._id}
                    className="flex min-w-0 items-center gap-3 rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-200">
                      {initials(item.actor?.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium">{item.summary}</p>
                      <p className="mt-0.5 truncate text-[10px] text-slate-500">
                        {item.actor?.name} · {item.project?.name}
                      </p>
                    </div>
                    <time
                      className="shrink-0 text-[10px] text-slate-400"
                      dateTime={item.createdAt}
                    >
                      {relativeTime(item.createdAt)}
                    </time>
                  </div>
                ))
              ) : (
                <p className="py-5 text-center text-sm text-slate-500 md:col-span-2">
                  Activity will appear here as your team works.
                </p>
              )}
            </div>
          </section>
        </>
      ) : (
        <section className="card p-8 text-center">
          <h2 className="font-semibold">Analytics unavailable</h2>
          <p className="mt-1 text-sm text-slate-500">Refresh the page to try again.</p>
        </section>
      )}
    </div>
  );
}
