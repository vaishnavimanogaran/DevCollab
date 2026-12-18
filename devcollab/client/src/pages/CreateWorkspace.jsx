import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import FormField from '../components/FormField.jsx';
import { Spinner } from '../components/Spinner.jsx';
import { useWorkspace } from '../hooks/useWorkspace.js';

export default function CreateWorkspace() {
  const { createWorkspace, workspaces } = useWorkspace();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', description: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const first = workspaces.length === 0;

  const onSubmit = async (e) => {
    e.preventDefault();
    const name = form.name.trim();
    if (name.length < 2) return setError('Workspace name must be at least 2 characters');
    setError('');
    setSubmitting(true);
    try {
      await createWorkspace({ name, description: form.description.trim() });
      toast.success('Workspace created. You are its Admin.');
      navigate('/app/dashboard', { replace: true });
    } catch (err) {
      setError(err.userMessage);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="text-2xl font-semibold">{first ? 'Create your first workspace' : 'New workspace'}</h1>
      <p className="mt-1 text-sm text-slate-500">
        A workspace is where your team plans and tracks work. You will be its Admin.
      </p>
      <form onSubmit={onSubmit} noValidate className="card mt-6 space-y-4 p-6">
        <FormField id="ws-name" label="Workspace name" error={error}>
          <input id="ws-name" className="input" maxLength={60} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. Platform Team" />
        </FormField>
        <FormField id="ws-desc" label="Description (optional)">
          <textarea id="ws-desc" rows={3} maxLength={300} className="input" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
        </FormField>
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting && <Spinner className="h-4 w-4" />} Create workspace
        </button>
      </form>
    </div>
  );
}
