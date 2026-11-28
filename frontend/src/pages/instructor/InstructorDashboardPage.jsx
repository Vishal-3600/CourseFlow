import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  BookOpen,
  CheckCircle2,
  Clock,
  Plus,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import AppLayout from '../../components/AppLayout';
import api from '../../api/client';

const PIE_COLORS = ['#64748B', '#F59E0B', '#10B981'];

export default function InstructorDashboardPage() {
  const [summary, setSummary] = useState(null);
  const [byCourse, setByCourse] = useState([]);
  const [breakdown, setBreakdown] = useState(null);
  const [eightWeeks, setEightWeeks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/dashboard/summary'),
      api.get('/dashboard/enrollments-by-course'),
      api.get('/dashboard/progress-breakdown'),
      api.get('/dashboard/completions-eight-weeks'),
    ])
      .then(([sumRes, courseRes, breakRes, weekRes]) => {
        if (!active) return;
        setSummary(sumRes.data);
        setByCourse(courseRes.data);
        setBreakdown(breakRes.data);
        setEightWeeks(weekRes.data);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.message || 'Failed to load dashboard analytics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const pieData = breakdown
    ? [
        { name: 'Not Started', value: breakdown.notStarted },
        { name: 'In Progress', value: breakdown.inProgress },
        { name: 'Completed', value: breakdown.completed },
      ]
    : [];

  return (
    <AppLayout breadcrumb="Dashboard">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#004ac6]">
            Workspace Ops • Live Telemetry
          </p>
          <h1 className="text-2xl font-bold text-[#0b1c30] tracking-tight mt-0.5">
            Instructor Dashboard
          </h1>
          <p className="text-sm text-[#434655] mt-1">
            Overview of course adoption, learner progress distribution, and completions (UTC).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/instructor/alerts"
            className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-[#0b1c30] inline-flex items-center gap-2 transition-colors"
          >
            <AlertTriangle className="w-4 h-4 text-rose-500" />
            <span>Inactivity Alerts</span>
          </Link>
          <Link
            to="/instructor/courses/new"
            className="h-9 px-4 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-semibold inline-flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Create Course</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white rounded-xl border border-slate-200 animate-pulse p-5" />
          ))}
        </div>
      ) : (
        <>
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
            <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4d556b]">
                    Total Learners
                  </span>
                  <div className="mt-1 text-3xl font-bold text-[#0b1c30] tabular-nums">
                    {summary?.totalLearners ?? 0}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-[#eff4ff] flex items-center justify-center text-[#004ac6]">
                  <Users className="w-5 h-5" />
                </div>
              </div>
              <p className="mt-3 text-xs text-[#4d556b]">Registered learner accounts</p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4d556b]">
                    Published Courses
                  </span>
                  <div className="mt-1 text-3xl font-bold text-[#0b1c30] tabular-nums">
                    {summary?.publishedCourses ?? 0}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-[#eff4ff] flex items-center justify-center text-[#4b41e1]">
                  <BookOpen className="w-5 h-5" />
                </div>
              </div>
              <Link
                to="/instructor/courses"
                className="mt-3 text-xs font-semibold text-[#004ac6] inline-flex items-center gap-1 hover:underline"
              >
                <span>Manage catalogue</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4d556b]">
                    Completions This Month
                  </span>
                  <div className="mt-1 text-3xl font-bold text-[#0b1c30] tabular-nums">
                    {summary?.completionsThisMonth ?? 0}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              </div>
              <p className="mt-3 text-xs text-[#4d556b]">UTC calendar month</p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4d556b]">
                    Learners In Progress
                  </span>
                  <div className="mt-1 text-3xl font-bold text-[#0b1c30] tabular-nums">
                    {summary?.inProgressLearners ?? 0}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600">
                  <Clock className="w-5 h-5" />
                </div>
              </div>
              <p className="mt-3 text-xs text-[#4d556b]">Active course enrollments</p>
            </div>
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            {/* Completions Last 8 Weeks */}
            <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/80 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-semibold text-[#0b1c30]">Completions Over Last 8 Weeks</h2>
                  <p className="text-xs text-[#4d556b]">Weekly course completions (Monday-aligned UTC)</p>
                </div>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={eightWeeks}>
                    <defs>
                      <linearGradient id="compGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563eb" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="weekLabel" tick={{ fontSize: 12, fill: '#434655' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#434655' }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="completions"
                      stroke="#2563eb"
                      strokeWidth={2}
                      fill="url(#compGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Progress Breakdown */}
            <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-sm">
              <h2 className="text-base font-semibold text-[#0b1c30]">Progress Breakdown</h2>
              <p className="text-xs text-[#4d556b] mb-4">All enrollments across your courses</p>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={72}
                      paddingAngle={3}
                    >
                      {pieData.map((_, idx) => (
                        <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex flex-col gap-1.5 text-xs">
                {pieData.map((entry, idx) => (
                  <div key={entry.name} className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-[#434655]">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: PIE_COLORS[idx] }}
                      />
                      {entry.name}
                    </span>
                    <span className="font-semibold text-[#0b1c30] tabular-nums">{entry.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Enrollments by Course */}
          <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-[#0b1c30]">Enrollments by Course</h2>
                <p className="text-xs text-[#4d556b]">Learner distribution across your courses</p>
              </div>
              <Link to="/instructor/courses" className="text-xs font-semibold text-[#004ac6] hover:underline">
                View All Courses
              </Link>
            </div>
            {byCourse.length === 0 ? (
              <p className="text-sm text-[#434655] py-8 text-center">
                No courses yet. Create your first course to start tracking enrollments.
              </p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byCourse}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="courseTitle" tick={{ fontSize: 12, fill: '#434655' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#434655' }} />
                    <Tooltip />
                    <Bar dataKey="enrollmentCount" name="Enrollments" fill="#2563eb" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </>
      )}
    </AppLayout>
  );
}
