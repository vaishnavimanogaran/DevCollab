import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';

export default function Forbidden() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-20 text-center">
      <ShieldAlert className="h-12 w-12 text-amber-500" aria-hidden="true" />
      <h1 className="mt-4 text-xl font-semibold">You do not have access to this page</h1>
      <p className="mt-2 text-sm text-slate-500">Your role in this workspace does not include this area. Ask a workspace Admin if you need access.</p>
      <Link to="/app/dashboard" className="btn-primary mt-6">Back to dashboard</Link>
    </div>
  );
}
