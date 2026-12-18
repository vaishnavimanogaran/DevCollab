import { useEffect, useState } from 'react';
import { CalendarDays, X } from 'lucide-react';
import Modal from './Modal.jsx';
import { ROLES } from '../utils/constants.js';
import TaskDiscussion from './TaskDiscussion.jsx';
import TaskAttachments from './TaskAttachments.jsx';

const STATUSES = ['Backlog', 'To Do', 'In Progress', 'In Review', 'Done'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

const initialForm = (task) => ({
  title: task?.title || '',
  description: task?.description || '',
  status: task?.status || 'Backlog',
  priority: task?.priority || 'Medium',
  assignee: task?.assignee?._id || '',
  dueDate: task?.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : '',
  labels: task?.labels?.join(', ') || '',
});

export default function TaskEditorModal({
  open,
  onClose,
  task,
  members,
  role,
  onSave,
  onDelete,
  workspaceId,
  projectId,
}) {
  const [form, setForm] = useState(initialForm(task));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const canManage = role === ROLES.ADMIN || role === ROLES.MANAGER;
  const isEditing = Boolean(task?._id);

  useEffect(() => {
    if (open) {
      setForm(initialForm(task));
      setError('');
    }
  }, [open, task]);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    const payload = canManage
      ? {
          ...form,
          assignee: form.assignee || null,
          dueDate: form.dueDate || null,
          labels: form.labels
            .split(',')
            .map((label) => label.trim())
            .filter(Boolean),
        }
      : { status: form.status };
    try {
      await onSave(payload);
      onClose();
    } catch (saveError) {
      setError(saveError.userMessage || 'Unable to save this task.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setSaving(true);
    setError('');
    try {
      await onDelete();
      onClose();
    } catch (deleteError) {
      setError(deleteError.userMessage || 'Unable to delete this task.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={task?._id ? 'Task details' : 'Create task'}
    >
      <form className="space-y-4" onSubmit={submit}>
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-lg font-semibold">
              {isEditing ? 'Task details' : 'New task'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {isEditing
                ? 'Update the details and keep work moving.'
                : 'Add a piece of work to this project.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="icon-button"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div>
          <label htmlFor="task-title" className="label">
            Title
          </label>
          <input
            id="task-title"
            className="input"
            required
            minLength={2}
            maxLength={160}
            disabled={!canManage}
            value={form.title}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
          />
        </div>
        <div>
          <label htmlFor="task-description" className="label">
            Description
          </label>
          <textarea
            id="task-description"
            className="input min-h-24 resize-y"
            maxLength={5000}
            disabled={!canManage}
            value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="task-status" className="label">
              Status
            </label>
            <select
              id="task-status"
              className="input"
              value={form.status}
              onChange={(event) => setForm({ ...form, status: event.target.value })}
            >
              {STATUSES.map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
          </div>
          {canManage && (
            <div>
              <label htmlFor="task-priority" className="label">
                Priority
              </label>
              <select
                id="task-priority"
                className="input"
                value={form.priority}
                onChange={(event) => setForm({ ...form, priority: event.target.value })}
              >
                {PRIORITIES.map((priority) => (
                  <option key={priority}>{priority}</option>
                ))}
              </select>
            </div>
          )}
        </div>
        {canManage && (
          <>
            <div>
              <label htmlFor="task-assignee" className="label">
                Assignee
              </label>
              <select
                id="task-assignee"
                className="input"
                value={form.assignee}
                onChange={(event) => setForm({ ...form, assignee: event.target.value })}
              >
                <option value="">Unassigned</option>
                {members.map((member) => (
                  <option key={member._id} value={member._id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="task-due-date" className="label flex items-center gap-1">
                  <CalendarDays className="h-3.5 w-3.5" /> Due date
                </label>
                <input
                  id="task-due-date"
                  type="date"
                  className="input"
                  value={form.dueDate}
                  onChange={(event) => setForm({ ...form, dueDate: event.target.value })}
                />
              </div>
              <div>
                <label htmlFor="task-labels" className="label">
                  Labels
                </label>
                <input
                  id="task-labels"
                  className="input"
                  placeholder="frontend, API"
                  value={form.labels}
                  onChange={(event) => setForm({ ...form, labels: event.target.value })}
                />
              </div>
            </div>
          </>
        )}
        {isEditing && (
          <p className="text-xs text-slate-500">
            Reported by {task.reporter?.name || 'a teammate'} · Created{' '}
            {new Date(task.createdAt).toLocaleDateString()}
          </p>
        )}
        {error && (
          <p className="text-sm text-red-600" role="alert">
            {error}
          </p>
        )}
        <div className="flex justify-between gap-2 pt-1">
          {isEditing && canManage ? (
            <button
              type="button"
              onClick={remove}
              className="btn-danger"
              disabled={saving}
            >
              Delete task
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save task'}
            </button>
          </div>
        </div>
      </form>
      {isEditing && (
        <TaskAttachments
          workspaceId={workspaceId}
          projectId={projectId}
          task={task}
        />
      )}
      {isEditing && (
        <TaskDiscussion
          workspaceId={workspaceId}
          projectId={projectId}
          taskId={task._id}
        />
      )}
    </Modal>
  );
}
