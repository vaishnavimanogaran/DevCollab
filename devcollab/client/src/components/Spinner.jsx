import { Loader2 } from 'lucide-react';

export function Spinner({ className = 'h-5 w-5' }) {
  return <Loader2 className={`animate-spin ${className}`} aria-hidden="true" />;
}

export function FullPageSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex min-h-screen items-center justify-center" role="status">
      <Spinner className="h-8 w-8 text-brand-600" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
