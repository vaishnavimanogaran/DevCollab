import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import AuthLayout from '../layouts/AuthLayout.jsx';
import RoleBadge from '../components/RoleBadge.jsx';
import { FullPageSpinner, Spinner } from '../components/Spinner.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useWorkspace } from '../hooks/useWorkspace.js';
import * as workspaceService from '../services/workspace.service.js';

export default function AcceptInvite() {
  const { token } = useParams();
  const { user, loading: authLoading } = useAuth();
  const { refresh, switchWorkspace } = useWorkspace();
  const navigate = useNavigate();
  const location = useLocation();
  const [invite, setInvite] = useState(null);
  const [error, setError] = useState('');
  const [accepting, setAccepting] = useState(false);

  useEffect(() => {
    workspaceService
      .previewInvite(token)
      .then(setInvite)
      .catch((err) => setError(err.userMessage));
  }, [token]);

  const accept = async () => {
    setAccepting(true);
    try {
      const ws = await workspaceService.acceptInvite(token);
      await refresh();
      switchWorkspace(ws._id);
      toast.success(`You joined ${ws.name} as ${ws.role}`);
      navigate('/app/dashboard', { replace: true });
    } catch (err) {
      setError(err.userMessage);
      setAccepting(false);
    }
  };

  if (authLoading || (!invite && !error)) return <FullPageSpinner />;

  if (error) {
    return (
      <AuthLayout title="Invite unavailable" subtitle={error}>
        <Link to="/" className="btn-secondary w-full">Go to DevCollab</Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title={`Join ${invite.workspaceName}`} subtitle={`${invite.invitedBy} invited you to collaborate.`}>
      <p className="flex items-center gap-2 text-sm">
        You will join as <RoleBadge role={invite.role} />
      </p>
      {invite.email && <p className="mt-2 text-xs text-slate-500">This invite is for {invite.email}.</p>}
      <div className="mt-6 space-y-3">
        {user ? (
          <button type="button" className="btn-primary w-full" onClick={accept} disabled={accepting}>
            {accepting && <Spinner className="h-4 w-4" />} Accept invite as {user.name}
          </button>
        ) : (
          <>
            <Link to="/login" state={{ from: location }} className="btn-primary w-full">Sign in to accept</Link>
            <Link to="/register" state={{ from: location }} className="btn-secondary w-full">Create an account</Link>
          </>
        )}
      </div>
    </AuthLayout>
  );
}
