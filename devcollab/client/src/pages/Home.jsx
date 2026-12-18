import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Check,
  CircleCheck,
  Clock3,
  MessageSquareText,
  ShieldCheck,
  Users,
  Zap,
} from 'lucide-react';
import Logo from '../components/Logo.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';

const features = [
  {
    icon: CircleCheck,
    title: 'A board that stays in sync',
    description:
      'Move work from backlog to done with a clear, shared view of what is next.',
  },
  {
    icon: MessageSquareText,
    title: 'The conversation stays close',
    description:
      'Discuss tasks, share project updates, and keep decisions beside the work.',
  },
  {
    icon: Users,
    title: 'The right access for every role',
    description:
      'Workspace-level roles keep team permissions clear as people collaborate.',
  },
  {
    icon: BarChart3,
    title: 'Progress you can understand',
    description:
      'See delivery trends, workload, and overdue tasks without building a report.',
  },
];

const previewTasks = [
  {
    title: 'Map the onboarding flow',
    label: 'Product',
    color: 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
    avatar: 'AL',
  },
  {
    title: 'Ship the workspace switcher',
    label: 'Frontend',
    color: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
    avatar: 'MK',
  },
];

export default function Home() {
  return (
    <main className="overflow-hidden">
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Link to="/" aria-label="DevCollab home">
          <Logo size={34} />
        </Link>
        <nav
          className="hidden items-center gap-8 text-sm font-medium text-slate-600 dark:text-slate-300 md:flex"
          aria-label="Main"
        >
          <a
            href="#features"
            className="transition hover:text-brand-600 dark:hover:text-brand-300"
          >
            Features
          </a>
          <a
            href="#workflow"
            className="transition hover:text-brand-600 dark:hover:text-brand-300"
          >
            How it works
          </a>
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeToggle />
          <Link
            to="/login"
            className="hidden px-3 py-2 text-sm font-medium text-slate-700 hover:text-brand-600 dark:text-slate-200 sm:inline-flex"
          >
            Sign in
          </Link>
          <Link to="/register" className="btn-primary !px-3 sm:!px-4">
            <span className="hidden sm:inline">Get started</span>
            <span className="sm:hidden">Start</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <section className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-10 sm:px-8 sm:pb-24 sm:pt-16 lg:grid-cols-[0.88fr_1.12fr] lg:gap-8 lg:pb-28 lg:pt-20">
        <div className="absolute -left-40 top-12 -z-10 h-96 w-96 rounded-full bg-brand-200/50 blur-3xl dark:bg-brand-600/15" />
        <div className="absolute -right-36 top-32 -z-10 h-80 w-80 rounded-full bg-sky-200/40 blur-3xl dark:bg-sky-500/10" />
        <div className="max-w-xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/80 px-3 py-1.5 text-xs font-medium text-brand-700 shadow-sm dark:border-brand-500/30 dark:bg-slate-900/80 dark:text-brand-300">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-100 dark:bg-brand-500/20">
              <Zap className="h-3 w-3" />
            </span>
            Teamwork, without the tab chaos
          </div>
          <h1 className="mt-6 text-4xl font-semibold leading-[1.08] tracking-tight text-slate-950 dark:text-white sm:text-5xl lg:text-6xl">
            Great work moves
            <span className="block bg-gradient-to-r from-brand-600 to-sky-500 bg-clip-text text-transparent">
              forward together.
            </span>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-slate-600 dark:text-slate-300 sm:text-lg">
            Plan projects, make ownership clear, and keep every conversation connected to
            the work. One calm, collaborative space for your team to ship.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/register" className="btn-primary !px-5 !py-3">
              Create your workspace <ArrowRight className="h-4 w-4" />
            </Link>
            <a href="#features" className="btn-secondary !px-5 !py-3">
              Explore the product
            </a>
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-emerald-500" /> Workspace-based roles
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-emerald-500" /> Live project updates
            </span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-2xl lg:ml-auto">
          <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-brand-200/70 via-white to-sky-100/70 blur-xl dark:from-brand-500/15 dark:via-slate-900 dark:to-sky-500/10" />
          <div className="card relative overflow-hidden rounded-2xl shadow-2xl shadow-brand-900/10 dark:shadow-black/30">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800 sm:px-5">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
                  <Users className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold">Website refresh</p>
                  <p className="text-[11px] text-slate-500">Product team · Sprint 08</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Live
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 overflow-hidden bg-slate-50/80 p-3 dark:bg-slate-950/60 sm:gap-3 sm:p-4">
              {[
                {
                  title: 'To do',
                  count: '04',
                  tasks: [
                    { title: 'Review landing page', label: 'Design', avatar: 'JS' },
                    { title: 'Plan release notes', label: 'Product', avatar: 'AL' },
                  ],
                },
                { title: 'In progress', count: '03', tasks: previewTasks },
                {
                  title: 'Done',
                  count: '08',
                  tasks: [
                    { title: 'Set up project space', label: 'Setup', avatar: 'MK' },
                    { title: 'Align on milestones', label: 'Planning', avatar: 'JS' },
                  ],
                },
              ].map((column) => (
                <section key={column.title} className="min-w-0">
                  <div className="mb-2 flex items-center justify-between gap-1 px-0.5">
                    <h2 className="truncate text-[10px] font-semibold text-slate-600 dark:text-slate-300 sm:text-xs">
                      {column.title}
                    </h2>
                    <span className="text-[10px] text-slate-400">{column.count}</span>
                  </div>
                  <div className="space-y-2">
                    {column.tasks.map((task) => (
                      <article
                        key={task.title}
                        className="rounded-lg border border-slate-200 bg-white p-2 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-3"
                      >
                        <p className="line-clamp-2 min-h-7 text-[10px] font-medium leading-4 text-slate-800 dark:text-slate-100 sm:text-xs">
                          {task.title}
                        </p>
                        <span
                          className={`mt-2 inline-flex max-w-full truncate rounded px-1.5 py-0.5 text-[9px] font-medium ${task.color || 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}
                        >
                          {task.label}
                        </span>
                        <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2 dark:border-slate-800">
                          <span className="inline-flex items-center gap-1 text-[9px] text-slate-400">
                            <Clock3 className="h-3 w-3" /> 2d
                          </span>
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-100 text-[8px] font-semibold text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
                            {task.avatar}
                          </span>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 dark:border-slate-800 sm:px-5">
              <div className="flex -space-x-2" aria-label="Three teammates online">
                {['AL', 'MK', 'JS'].map((initials, index) => (
                  <span
                    key={initials}
                    className={`flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-[9px] font-semibold text-white dark:border-slate-900 ${['bg-brand-500', 'bg-sky-500', 'bg-emerald-500'][index]}`}
                  >
                    {initials}
                  </span>
                ))}
                <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-slate-100 text-[9px] text-slate-600 dark:border-slate-900 dark:bg-slate-800 dark:text-slate-300">
                  +2
                </span>
              </div>
              <div className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400 sm:text-xs">
                <MessageSquareText className="h-3.5 w-3.5 text-brand-500" /> A decision,
                right where it belongs.
              </div>
            </div>
          </div>
          <div className="absolute -bottom-5 -left-3 hidden items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-lg dark:border-slate-700 dark:bg-slate-900 sm:flex">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300">
              <CircleCheck className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold">Milestone complete</p>
              <p className="text-[10px] text-slate-500">Your team is moving forward</p>
            </div>
          </div>
        </div>
      </section>

      <section
        id="features"
        className="border-y border-slate-200 bg-white/70 py-16 dark:border-slate-800 dark:bg-slate-900/40 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-600 dark:text-brand-400">
              Everything in one flow
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              Less chasing. More making.
            </h2>
            <p className="mt-4 text-sm leading-6 text-slate-600 dark:text-slate-400 sm:text-base">
              The essentials for teams to coordinate, communicate, and deliver—without
              adding more process.
            </p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon: Icon, title, description }, index) => (
              <article
                key={title}
                className="card p-5 transition hover:-translate-y-1 hover:shadow-md"
              >
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${['bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300', 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300', 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300', 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300'][index]}`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        id="workflow"
        className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-2"
      >
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-600 dark:text-brand-400">
            A clearer way to work
          </p>
          <h2 className="mt-3 max-w-lg text-3xl font-semibold tracking-tight sm:text-4xl">
            From first idea to shipped work.
          </h2>
          <p className="mt-4 max-w-xl text-sm leading-6 text-slate-600 dark:text-slate-400 sm:text-base">
            Give every project a home, every task an owner, and every teammate the context
            to make progress.
          </p>
          <Link
            to="/register"
            className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400"
          >
            Start with your team <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="space-y-3">
          {[
            [
              '01',
              'Bring work into focus',
              'Organize initiatives into projects and keep the next steps visible.',
            ],
            [
              '02',
              'Make ownership obvious',
              'Assign tasks, set priorities, and agree on a realistic timeline.',
            ],
            [
              '03',
              'Keep momentum together',
              'Share updates in context and see progress as it happens.',
            ],
          ].map(([number, title, description]) => (
            <article key={number} className="card flex gap-4 p-4 sm:p-5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                {number}
              </span>
              <div>
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-1 text-sm leading-5 text-slate-500 dark:text-slate-400">
                  {description}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-5 mb-14 overflow-hidden rounded-2xl bg-slate-950 px-6 py-12 text-center text-white sm:mx-8 sm:mb-20 sm:px-10 sm:py-16">
        <div className="mx-auto max-w-2xl">
          <ShieldCheck className="mx-auto h-8 w-8 text-brand-300" />
          <h2 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">
            Make good work easier to do.
          </h2>
          <p className="mt-3 text-sm leading-6 text-slate-300 sm:text-base">
            Set up a shared space for your next project and bring the team along.
          </p>
          <Link
            to="/register"
            className="btn-primary mt-6 bg-white !text-slate-900 hover:!bg-slate-100"
          >
            Create your workspace <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 border-t border-slate-200 px-5 py-6 dark:border-slate-800 sm:flex-row sm:px-8">
        <Logo size={28} />
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Thoughtful teamwork, from planning to done.
        </p>
        <div className="flex items-center gap-4 text-sm text-slate-500 dark:text-slate-400">
          <Link to="/login" className="hover:text-brand-600 dark:hover:text-brand-300">
            Sign in
          </Link>
          <Link to="/register" className="hover:text-brand-600 dark:hover:text-brand-300">
            Create account
          </Link>
        </div>
      </footer>
    </main>
  );
}
