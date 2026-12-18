import { Component } from 'react';
import { Link } from 'react-router-dom';
import { CircleAlert, RotateCw } from 'lucide-react';

export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('Unhandled application render error:', error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <section className="card w-full max-w-md p-8 text-center" role="alert">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-300">
            <CircleAlert className="h-6 w-6" />
          </span>
          <h1 className="mt-4 text-xl font-semibold">This page ran into a problem</h1>
          <p className="mt-2 text-sm text-slate-500">
            Your work is still safe. Reload the page or return to the dashboard.
          </p>
          <div className="mt-6 flex justify-center gap-2">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => window.location.reload()}
            >
              <RotateCw className="h-4 w-4" /> Reload
            </button>
            <Link to="/app" className="btn-primary">
              Go to dashboard
            </Link>
          </div>
        </section>
      </main>
    );
  }
}
