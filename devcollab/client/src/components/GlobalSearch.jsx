import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FileSearch, FolderKanban, LoaderCircle, Search } from 'lucide-react';
import { useWorkspace } from '../hooks/useWorkspace.js';
import * as searchService from '../services/search.service.js';

export default function GlobalSearch() {
  const { current } = useWorkspace();
  const navigate = useNavigate();
  const location = useLocation();
  const containerRef = useRef(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ projects: [], tasks: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const value = query.trim();
    if (!current || value.length < 2) {
      setResults({ projects: [], tasks: [] });
      setLoading(false);
      setError('');
      return undefined;
    }

    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      setError('');
      searchService
        .searchWorkspace(current._id, value)
        .then((nextResults) => {
          if (active) setResults(nextResults);
        })
        .catch((requestError) => {
          if (active) setError(requestError.userMessage || 'Search is unavailable.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [current, query]);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, [open]);

  const goToProject = (projectId, taskId = '') => {
    setOpen(false);
    setQuery('');
    navigate(`/app/projects/${projectId}/board${taskId ? `?task=${taskId}` : ''}`);
  };
  const hasResults = results.projects.length || results.tasks.length;

  return (
    <div className="relative hidden w-full max-w-sm sm:block" ref={containerRef}>
      <label htmlFor="global-search" className="sr-only">
        Search projects and tasks
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          id="global-search"
          className="input !h-9 !py-1.5 !pl-9 !pr-9 text-sm"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setOpen(false);
            if (event.key === 'Enter' && results.tasks[0])
              goToProject(results.tasks[0].project._id, results.tasks[0]._id);
            else if (event.key === 'Enter' && results.projects[0])
              goToProject(results.projects[0]._id);
          }}
          placeholder="Search projects and tasks..."
          autoComplete="off"
          role="combobox"
          aria-expanded={open && query.trim().length >= 2}
          aria-controls="global-search-results"
          aria-autocomplete="list"
        />
        {loading && (
          <LoaderCircle className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-slate-400" />
        )}
      </div>
      {open && query.trim().length >= 2 && (
        <div
          id="global-search-results"
          className="card absolute left-0 right-0 top-11 z-50 max-h-[min(26rem,70vh)] overflow-y-auto p-2 shadow-xl"
          role="listbox"
          aria-label="Search results"
        >
          {error ? (
            <p className="px-3 py-5 text-center text-xs text-red-600" role="alert">
              {error}
            </p>
          ) : loading ? (
            <p className="px-3 py-5 text-center text-xs text-slate-500">Searching...</p>
          ) : hasResults ? (
            <>
              {!!results.projects.length && (
                <div className="px-2 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Projects
                </div>
              )}
              {results.projects.map((project) => (
                <button
                  key={project._id}
                  type="button"
                  role="option"
                  aria-selected="false"
                  onClick={() => goToProject(project._id)}
                  className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-lg"
                    style={{
                      backgroundColor: `${project.color}18`,
                      color: project.color,
                    }}
                  >
                    <FolderKanban className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {project.name}
                    </span>
                    <span className="block truncate text-xs text-slate-500">
                      {project.description || 'Project'}
                    </span>
                  </span>
                </button>
              ))}
              {!!results.tasks.length && (
                <div className="px-2 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Tasks
                </div>
              )}
              {results.tasks.map((task) => (
                <button
                  key={task._id}
                  type="button"
                  role="option"
                  aria-selected="false"
                  onClick={() => goToProject(task.project._id, task._id)}
                  className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800">
                    <FileSearch className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {task.title}
                    </span>
                    <span className="block truncate text-xs text-slate-500">
                      {task.project?.name} · {task.status}
                    </span>
                  </span>
                </button>
              ))}
            </>
          ) : (
            <p className="px-3 py-5 text-center text-xs text-slate-500">
              No matches found for “{query}”.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
