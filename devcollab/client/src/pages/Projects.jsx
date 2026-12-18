import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowUpRight,
  FolderKanban,
  MoreHorizontal,
  Plus,
  Settings2,
  Trash2,
} from 'lucide-react';
import ConfirmModal from '../components/ConfirmModal.jsx';
import ProjectModal from '../components/ProjectModal.jsx';
import { useWorkspace } from '../hooks/useWorkspace.js';
import { ROLES } from '../utils/constants.js';
import * as projectService from '../services/project.service.js';

export default function Projects() {
  const { current, role } = useWorkspace();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [savingDelete, setSavingDelete] = useState(false);
  const canManage = role === ROLES.ADMIN || role === ROLES.MANAGER;
  const canDelete = role === ROLES.ADMIN;

  const refresh = useCallback(async () => {
    if (!current) return;
    setLoading(true);
    try {
      setProjects(await projectService.listProjects(current._id));
    } catch (error) {
      toast.error(error.userMessage || 'Could not load projects.');
    } finally {
      setLoading(false);
    }
  }, [current]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const saveProject = async (payload) => {
    if (editing) await projectService.updateProject(current._id, editing._id, payload);
    else await projectService.createProject(current._id, payload);
    toast.success(editing ? 'Project updated' : 'Project created');
    await refresh();
  };

  const deleteProject = async () => {
    setSavingDelete(true);
    try {
      await projectService.deleteProject(current._id, deleting._id);
      setProjects((items) => items.filter((item) => item._id !== deleting._id));
      setDeleting(null);
      toast.success('Project deleted');
    } catch (error) {
      toast.error(error.userMessage || 'Could not delete the project.');
    } finally {
      setSavingDelete(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-brand-600 dark:text-brand-400">
            {current?.name}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Projects</h1>
          <p className="mt-1 text-sm text-slate-500">
            A focused space for every team initiative.
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> New project
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="card h-52 animate-pulse bg-slate-100 dark:bg-slate-800"
            />
          ))}
        </div>
      ) : projects.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => (
            <article
              key={project._id}
              className="card group flex min-h-52 flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="h-1.5" style={{ backgroundColor: project.color }} />
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start gap-3">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: `${project.color}18`,
                      color: project.color,
                    }}
                  >
                    <FolderKanban className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/app/projects/${project._id}/board`}
                      className="font-semibold hover:text-brand-600"
                    >
                      {project.name}
                    </Link>
                    <p className="mt-1 line-clamp-2 min-h-10 text-sm text-slate-500">
                      {project.description || 'No description yet.'}
                    </p>
                  </div>
                  {canManage && (
                    <div className="flex gap-1 opacity-70 transition group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(project);
                          setModalOpen(true);
                        }}
                        className="icon-button"
                        aria-label={`Edit ${project.name}`}
                      >
                        <Settings2 className="h-4 w-4" />
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => setDeleting(project)}
                          className="icon-button text-red-600"
                          aria-label={`Delete ${project.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  )}
                  {!canManage && (
                    <MoreHorizontal
                      className="h-4 w-4 text-slate-400"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <div className="mt-auto pt-5">
                  <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
                    <span>
                      {project.completedTaskCount}/{project.taskCount} tasks complete
                    </span>
                    <span>{project.progress}%</span>
                  </div>
                  <div
                    className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                    role="progressbar"
                    aria-label={`${project.name} progress`}
                    aria-valuenow={project.progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${project.progress}%`,
                        backgroundColor: project.color,
                      }}
                    />
                  </div>
                  <Link
                    to={`/app/projects/${project._id}/board`}
                    className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400"
                  >
                    Open board <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <section className="card flex min-h-72 flex-col items-center justify-center p-8 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
            <FolderKanban className="h-6 w-6" />
          </span>
          <h2 className="mt-4 font-semibold">Your first project starts here</h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            Create a project to organize work, assign tasks, and keep everyone moving in
            the same direction.
          </p>
          {canManage && (
            <button
              type="button"
              className="btn-primary mt-5"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" /> Create project
            </button>
          )}
        </section>
      )}

      <ProjectModal
        open={modalOpen}
        project={editing}
        onClose={() => setModalOpen(false)}
        onSave={saveProject}
      />
      <ConfirmModal
        open={Boolean(deleting)}
        title="Delete project?"
        message={`“${deleting?.name}” and its tasks will be permanently deleted.`}
        confirmLabel="Delete project"
        danger
        loading={savingDelete}
        onConfirm={deleteProject}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
