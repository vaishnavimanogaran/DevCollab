import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import Modal from './Modal.jsx';
import { useWorkspace } from '../hooks/useWorkspace.js';
import * as workspaceService from '../services/workspace.service.js';

const COLORS = ['#4f46e5', '#0f766e', '#ea580c', '#db2777', '#2563eb'];

export default function ProjectModal({ open, onClose, project, onSave }) {
  const { current } = useWorkspace();
  const [members, setMembers] = useState([]);
  const [form, setForm] = useState({
    name: '',
    description: '',
    color: COLORS[0],
    members: [],
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !current) return;
    let active = true;
    workspaceService
      .getMembers(current._id)
      .then((items) => {
        if (active) {
          setMembers(items);
          if (!project)
            setForm((value) => ({
              ...value,
              members: items.map(({ user }) => String(user._id)),
            }));
        }
      })
      .catch(() => {
        if (active) setError('Unable to load workspace members.');
      });
    setForm({
      name: project?.name || '',
      description: project?.description || '',
      color: project?.color || COLORS[0],
      members: project?.members?.map((member) => String(member?._id || member)) || [],
    });
    setError('');
    return () => {
      active = false;
    };
  }, [open, current, project]);

  const toggleMember = (id) => {
    setForm((value) => ({
      ...value,
      members: value.members.includes(id)
        ? value.members.filter((memberId) => memberId !== id)
        : [...value.members, id],
    }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSave({ ...form, members: form.members });
      onClose();
    } catch (saveError) {
      setError(saveError.userMessage || 'Unable to save this project.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={project ? 'Edit project' : 'Create project'}
    >
      <form className="space-y-5" onSubmit={submit}>
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-lg font-semibold">
              {project ? 'Project settings' : 'Create a project'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Keep your team aligned around a shared outcome.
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
          <label htmlFor="project-name" className="label">
            Project name
          </label>
          <input
            id="project-name"
            className="input"
            autoFocus
            maxLength={80}
            required
            minLength={2}
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
          />
        </div>
        <div>
          <label htmlFor="project-description" className="label">
            Description
          </label>
          <textarea
            id="project-description"
            className="input min-h-20 resize-y"
            maxLength={500}
            value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
          />
        </div>
        <fieldset>
          <legend className="label">Project color</legend>
          <div className="flex gap-2">
            {COLORS.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setForm({ ...form, color })}
                className={`h-7 w-7 rounded-full ring-offset-2 ring-offset-white transition dark:ring-offset-slate-900 ${form.color === color ? 'ring-2 ring-slate-900 dark:ring-white' : ''}`}
                style={{ backgroundColor: color }}
                aria-label={`Select ${color}`}
                aria-pressed={form.color === color}
              />
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="label">Project members</legend>
          <div className="max-h-36 space-y-2 overflow-auto rounded-lg border border-slate-200 p-3 dark:border-slate-700">
            {members.map(({ user }) => (
              <label
                key={user._id}
                className="flex cursor-pointer items-center gap-2 text-sm"
              >
                <input
                  type="checkbox"
                  checked={form.members.includes(String(user._id))}
                  onChange={() => toggleMember(String(user._id))}
                />
                <span>{user.name}</span>
                <span className="ml-auto text-xs text-slate-500">{user.email}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {error && (
          <p className="text-sm text-red-600" role="alert">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving…' : project ? 'Save changes' : 'Create project'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
