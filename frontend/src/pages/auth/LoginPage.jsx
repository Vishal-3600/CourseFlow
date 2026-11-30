import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, Mail, Lock, Eye, EyeOff, ArrowRight, AlertCircle, User, BookOpen, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const DEMO_ACCOUNTS = [
  {
    role: 'Learner',
    email: 'alice@courseflow.demo',
    password: 'DemoLearner123!',
    icon: User,
  },
  {
    role: 'Instructor',
    email: 'instructor@courseflow.demo',
    password: 'DemoInstructor123!',
    icon: BookOpen,
  },
  {
    role: 'Admin',
    email: 'admin@courseflow.demo',
    password: 'DemoAdmin123!',
    icon: ShieldCheck,
  },
];

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState('');

  const roleHome = (role) =>
    role === 'ADMIN'
      ? '/admin/dashboard'
      : role === 'INSTRUCTOR'
      ? '/instructor/dashboard'
      : '/learner/my-learning';

  useEffect(() => {
    if (user) {
      navigate(roleHome(user.role), { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await login(email, password);
      navigate(roleHome(data.user?.role), { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (account) => {
    setError('');
    setDemoLoadingRole(account.role);
    try {
      const data = await login(account.email, account.password);
      navigate(roleHome(data.user?.role), { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || `Demo ${account.role} login failed.`);
    } finally {
      setDemoLoadingRole('');
    }
  };

  return (
    <div className="min-h-screen bg-[#edf0f5] p-4 flex flex-col justify-between">
      <header className="glass !rounded-[18px] max-w-[1400px] w-full mx-auto px-5 py-3 flex items-center justify-between">
        <Link to="/login" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-[14px] bg-[#245bd6] flex items-center justify-center text-white shadow-[0_6px_15px_#245bd633]">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <span className="text-[20px] font-extrabold text-[#182230] tracking-[-0.06em]">courseflow.</span>
            <div className="text-[11px] text-[#64748b]">Learning platform</div>
          </div>
        </Link>
        <Link to="/register" className="forma-btn !py-2 !px-3.5 text-xs">
          Create Learner Account
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-2 py-10">
        <div className="w-full max-w-[440px]">
          <div className="text-center mb-6">
            <div className="text-[11px] font-bold tracking-[1.8px] text-[#245bd6] uppercase mb-2">
              WELCOME BACK
            </div>
            <h1 className="text-3xl font-extrabold text-[#182230] tracking-[-0.04em]">Sign in to CourseFlow</h1>
            <p className="text-sm text-[#64748b] mt-1.5">Learn with purpose. Progress every day.</p>
          </div>

          <div className="glass p-6 sm:p-8">
            {error && (
              <div className="mb-4 p-3 rounded-[13px] bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-sm text-rose-700">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#182230] mb-1.5" htmlFor="email">
                  Work Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#64748b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full h-11 pl-10 pr-3.5 rounded-[13px] bg-[#f7f9fc] border border-[#cbd5e1] text-sm text-[#182230] placeholder:text-[#64748b] focus:bg-white focus:border-[#245bd6] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#182230] mb-1.5" htmlFor="password">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#64748b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full h-11 pl-10 pr-10 rounded-[13px] bg-[#f7f9fc] border border-[#cbd5e1] text-sm text-[#182230] placeholder:text-[#64748b] focus:bg-white focus:border-[#245bd6] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-[#182230] p-1"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={submitting || Boolean(demoLoadingRole)} className="forma-btn-primary w-full mt-2">
                <span>{submitting ? 'Signing in...' : 'Sign in to CourseFlow'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-5 pt-5 border-t border-[#dce2ea]">
              <div className="text-[11px] font-bold tracking-[1.4px] text-[#64748b] uppercase text-center mb-3">
                Quick Demo Access (One-Click)
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {DEMO_ACCOUNTS.map((account) => {
                  const Icon = account.icon;
                  const isLoading = demoLoadingRole === account.role;
                  return (
                    <button
                      key={account.role}
                      type="button"
                      disabled={submitting || Boolean(demoLoadingRole)}
                      onClick={() => handleDemoLogin(account)}
                      className="forma-btn !py-2.5 !px-2 text-xs flex flex-col items-center justify-center gap-1 disabled:opacity-60"
                      title={`Sign in as ${account.role} (${account.email})`}
                    >
                      <Icon className="w-4 h-4 text-[#245bd6]" />
                      <span>{isLoading ? 'Loading...' : account.role}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-[#dce2ea] text-center">
              <p className="text-xs text-[#64748b]">
                New learner joining a training cohort?{' '}
                <Link to="/register" className="font-semibold text-[#245bd6] hover:underline">
                  Register as Learner
                </Link>
              </p>
            </div>
          </div>
        </div>
      </main>

      <footer className="py-3 text-center text-xs text-[#64748b]">
        CourseFlow Learning Operations Platform
      </footer>
    </div>
  );
}
