import { useCallback, useEffect, useState } from 'react';
import { Copy, Link2, Trash2, UserMinus } from 'lucide-react';
import toast from 'react-hot-toast';
import ConfirmModal from '../components/ConfirmModal.jsx';
import RoleBadge from '../components/RoleBadge.jsx';
import { Spinner } from '../components/Spinner.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useWorkspace } from '../hooks/useWorkspace.js';
import * as workspaceService from '../services/workspace.service.js';
import { ROLE_LIST, ROLES } from '../utils/constants.js';
import { validateEmail } from '../utils/validators.js';

export default function Members() {
  const { user } = useAuth();
  const { current, refresh } = useWorkspace();
  const wsId = current?._id;

  const [members, setMembers] = useState([]);
  const [invites, setInvites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [invite, setInvite] = useState({ email: '', role: ROLES.DEVELOPER });
  const [inviteError, setInviteError] = useState('');
  const [creating, setCreating] = useState(false);
  const [newLink, setNewLink] = useState('');
  const [confirm, setConfirm] = useState(null); // { type: 'remove'|'delete', member? }
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [m, i] = await Promise.all([workspaceService.getMembers(wsId), workspaceService.getInvites(wsId)]);
      setMembers(m);
      setInvites(i);
    } catch (err) {
      toast.error(err.userMessage);
    } finally {
      setLoading(false);
    }
  }, [wsId]);

  useEffect(() => {
    if (wsId) {
      setNewLink('');
      load();
    }
  }, [wsId, load]);

  const changeRole = async (member, role) => {
    try {
      setMembers(await workspaceService.changeRole(wsId, member.user._id, role));
      await refresh(); // in case the admin changed their own role
      toast.success(`${member.user.name} is now ${role}`);
    } catch (err) {
      toast.error(err.userMessage);
      load();
    }
  };

  const createInvite = async (e) => {
    e.preventDefault();
    if (invite.email && validateEmail(invite.email)) return setInviteError('Enter a valid email or leave it blank');
    setInviteError('');
    setCreating(true);
    try {
      const { link } = await workspaceService.createInvite(wsId, {
        email: invite.email.trim() || undefined,
        role: invite.role,
      });
      setNewLink(link);
      setInvite((i) => ({ ...i, email: '' }));
      setInvites(await workspaceService.getInvites(wsId));
      toast.success('Invite link created');
    } catch (err) {
      setInviteError(err.userMessage);
    } finally {
      setCreating(false);
    }
  };

  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Link copied');
    } catch {
      toast.error('Could not copy. Select and copy the link manually.');
    }
  };

  const revoke = async (inv) => {
    try {
      await workspaceService.revokeInvite(wsId, inv._id);
      setInvites((list) => list.filter((i) => i._id !== inv._id));
      toast.success('Invite revoked');
    } catch (err) {
      toast.error(err.userMessage);
    }
  };

  const runConfirm = async () => {
    setBusy(true);
    try {
      if (confirm.type === 'remove') {
        await workspaceService.removeMember(wsId, confirm.member.user._id);
        toast.success('Member removed');
        setConfirm(null);
        await Promise.all([load(), refresh()]);
      } else {
        await workspaceService.remove(wsId);
        toast.success('Workspace deleted');
        setConfirm(null);
        await refresh();
      }
    } catch (err) {
      toast.error(err.userMessage);
      setConfirm(null);
    } finally {
      setBusy(false);
    }
  };

  if (!current) return null;

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Members</h1>
        <p className="mt-1 text-sm text-slate-500">Manage who can access {current.name} and what they can do.</p>
      </div>

      <section className="card overflow-hidden" aria-labelledby="members-h">
        <h2 id="members-h" className="border-b border-slate-200 px-5 py-3 font-semibold dark:border-slate-800">
          Team ({members.length})
        </h2>
        {loading ? (
          <div className="space-y-3 p-5" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-10 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
            ))}
          </div>
        ) : (
          <ul className="divide-y divide-slate-200 dark:divide-slate-800">
            {members.map((m) => {
              const isMe = m.user._id === user._id;
              return (
                <li key={m.user._id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700" aria-hidden="true">
                    {m.user.name[0].toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {m.user.name} {isMe && <span className="text-xs text-slate-400">(you)</span>}
                    </p>
                    <p className="truncate text-xs text-slate-500">{m.user.email}</p>
                  </div>
                  <label className="sr-only" htmlFor={`role-${m.user._id}`}>
                    Role for {m.user.name}
                  </label>
                  <select id={`role-${m.user._id}`} className="input !w-auto py-1.5" value={m.role} onChange={(e) => changeRole(m, e.target.value)}>
                    {ROLE_LIST.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                  <button type="button" className="btn-secondary !px-2.5 !py-1.5" onClick={() => setConfirm({ type: 'remove', member: m })} aria-label={`Remove ${m.user.name}`}>
                    <UserMinus className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="card p-5" aria-labelledby="invite-h">
        <h2 id="invite-h" className="font-semibold">Invite someone</h2>
        <p className="mt-1 text-xs text-slate-500">
          Leave email blank for an open link. Invites are single-use and expire in 7 days. If you enter an email, only that account can accept.
        </p>
        <form onSubmit={createInvite} noValidate className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-[14rem] flex-1">
            <label htmlFor="inv-email" className="label">Email (optional)</label>
            <input id="inv-email" type="email" className="input" value={invite.email} onChange={(e) => setInvite((i) => ({ ...i, email: e.target.value }))} placeholder="teammate@company.com" />
          </div>
          <div>
            <label htmlFor="inv-role" className="label">Role</label>
            <select id="inv-role" className="input" value={invite.role} onChange={(e) => setInvite((i) => ({ ...i, role: e.target.value }))}>
              {ROLE_LIST.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn-primary" disabled={creating}>
            {creating ? <Spinner className="h-4 w-4" /> : <Link2 className="h-4 w-4" />} Create invite
          </button>
        </form>
        {inviteError && <p role="alert" className="mt-2 text-xs text-red-600">{inviteError}</p>}
        {newLink && (
          <div className="mt-4 rounded-lg bg-brand-50 p-3 dark:bg-brand-500/10">
            <p className="text-xs font-medium">Share this link now. It will not be shown again.</p>
            <div className="mt-2 flex items-center gap-2">
              <input readOnly value={newLink} className="input text-xs" onFocus={(e) => e.target.select()} aria-label="Invite link" />
              <button type="button" className="btn-secondary" onClick={() => copy(newLink)}>
                <Copy className="h-4 w-4" /> Copy
              </button>
            </div>
          </div>
        )}

        {invites.length > 0 && (
          <div className="mt-5">
            <h3 className="text-sm font-medium">Pending invites</h3>
            <ul className="mt-2 divide-y divide-slate-200 dark:divide-slate-800">
              {invites.map((inv) => (
                <li key={inv._id} className="flex items-center gap-3 py-2 text-sm">
                  <span className="min-w-0 flex-1 truncate">{inv.email || 'Open link invite'}</span>
                  <RoleBadge role={inv.role} />
                  <span className="hidden text-xs text-slate-400 sm:inline">expires {new Date(inv.expiresAt).toLocaleDateString()}</span>
                  <button type="button" className="text-slate-400 hover:text-red-600" onClick={() => revoke(inv)} aria-label="Revoke invite">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="card border-red-200 p-5 dark:border-red-500/30" aria-labelledby="danger-h">
        <h2 id="danger-h" className="font-semibold text-red-600">Danger zone</h2>
        <p className="mt-1 text-sm text-slate-500">Deleting a workspace removes it for every member. This cannot be undone.</p>
        <button type="button" className="btn-danger mt-4" onClick={() => setConfirm({ type: 'delete' })}>
          Delete workspace
        </button>
      </section>

      <ConfirmModal
        open={!!confirm}
        danger
        loading={busy}
        title={confirm?.type === 'delete' ? `Delete ${current.name}?` : 'Remove member?'}
        message={
          confirm?.type === 'delete'
            ? 'All workspace data will be permanently removed.'
            : `${confirm?.member?.user.name} will lose access to this workspace.`
        }
        confirmLabel={confirm?.type === 'delete' ? 'Delete workspace' : 'Remove'}
        onConfirm={runConfirm}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
