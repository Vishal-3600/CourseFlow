import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, Mail, Lock, Eye, EyeOff, ArrowRight, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      navigate(user.role === 'INSTRUCTOR' ? '/instructor/dashboard' : '/learner/catalogue', { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await login(email, password);
      const role = data.user?.role;
      navigate(role === 'INSTRUCTOR' ? '/instructor/dashboard' : '/learner/catalogue', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f9ff] flex flex-col justify-between">
      <header className="h-16 w-full max-w-[1440px] mx-auto px-6 flex items-center justify-between">
        <Link to="/login" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#2563eb] flex items-center justify-center text-white shadow-sm">
            <BookOpen className="w-4 h-4" />
          </div>
          <span className="text-base font-bold text-[#0b1c30] tracking-tight">CourseFlow</span>
          <span className="px-2 py-0.5 rounded-full bg-[#e5eeff] text-[#434655] text-[11px] font-semibold uppercase tracking-wider">
            Enterprise
          </span>
        </Link>
        <Link to="/register" className="text-sm font-semibold text-[#004ac6] hover:underline">
          Create Learner Account
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <div className="w-[640px] h-[480px] rounded-full bg-[#dbe1ff]/40 blur-3xl" />
        </div>

        <div className="relative z-10 w-full max-w-[440px] flex flex-col items-center">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#2563eb] text-white shadow-md mb-4">
              <BookOpen className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold text-[#0b1c30] tracking-tight">Sign in to CourseFlow</h1>
            <p className="text-sm text-[#434655] mt-1">Enterprise Learning &amp; Training Operations</p>
          </div>

          <div className="w-full bg-white rounded-xl border border-slate-200/80 shadow-xl p-6 sm:p-8">
            {error && (
              <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-sm text-rose-700">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#0b1c30] mb-1.5" htmlFor="email">
                  Work Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#737686] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full h-10 pl-9 pr-3 rounded-lg bg-[#eff4ff] border border-transparent text-sm text-[#0b1c30] placeholder:text-[#737686] focus:bg-white focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0b1c30] mb-1.5" htmlFor="password">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#737686] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full h-10 pl-9 pr-10 rounded-lg bg-[#eff4ff] border border-transparent text-sm text-[#0b1c30] placeholder:text-[#737686] focus:bg-white focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#737686] hover:text-[#0b1c30] p-1"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-10 mt-2 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors disabled:opacity-60"
              >
                <span>{submitting ? 'Signing in...' : 'Sign in to CourseFlow'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100 text-center">
              <p className="text-xs text-[#434655]">
                New learner joining a training cohort?{' '}
                <Link to="/register" className="font-semibold text-[#004ac6] hover:underline">
                  Register as Learner
                </Link>
              </p>
            </div>
          </div>
        </div>
      </main>

      <footer className="py-4 text-center text-xs text-[#737686]">
        CourseFlow Learning Operations Platform
      </footer>
    </div>
  );
}
