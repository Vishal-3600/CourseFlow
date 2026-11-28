import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NotFoundPage() {
  const { user } = useAuth();
  const home = user
    ? user.role === 'INSTRUCTOR'
      ? '/instructor/dashboard'
      : '/learner/catalogue'
    : '/login';

  return (
    <div className="min-h-screen bg-[#f8f9ff] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#2563eb]">404</p>
        <h1 className="mt-2 text-2xl font-bold text-[#0b1c30]">Page not found</h1>
        <p className="mt-2 text-sm text-[#434655]">
          The page you requested does not exist or you do not have permission to view it.
        </p>
        <Link
          to={home}
          className="mt-6 inline-flex items-center justify-center h-9 px-4 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-semibold transition-colors"
        >
          Return to Workspace
        </Link>
      </div>
    </div>
  );
}
