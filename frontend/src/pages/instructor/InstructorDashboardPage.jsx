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
import LearnerPulseSection from '../../components/LearnerPulseSection';
import api from '../../api/client';

const PIE_COLORS = ['#64748B', '#F59E0B', '#10B981'];

export default function InstructorDashboardPage() {
  const [summary, setSummary] = useState(null);
  const [byCourse, setByCourse] = useState([]);
  const [breakdown, setBreakdown] = useState(null);
  const [eightWeeks, setEightWeeks] = useState([]);
  const [pulse, setPulse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/dashboard/summary'),
      api.get('/dashboard/enrollments-by-course'),
      api.get('/dashboard/progress-breakdown'),
      api.get('/dashboard/completions-eight-weeks'),
      api.get('/dashboard/learner-pulse'),
    ])
      .then(([sumRes, courseRes, breakRes, weekRes, pulseRes]) => {
        if (!active) return;
        setSummary(sumRes.data);
        setByCourse(courseRes.data);
        setBreakdown(breakRes.data);
        setEightWeeks(weekRes.data);
        setPulse(pulseRes.data);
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
      <div className="glass p-6 sm:p-7 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#f8faff]/90">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[1.8px] text-[#245bd6]">
            WORKSPACE OPS • LIVE TELEMETRY
          </p>
          <h1 className="text-3xl font-extrabold text-[#182230] tracking-[-0.04em] mt-1">
            Instructor Dashboard
          </h1>
          <p className="text-sm text-[#64748b] mt-1">
            Overview of course adoption, learner progress distribution, and completions (UTC).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/instructor/alerts" className="forma-btn !py-2 !px-3.5 text-xs">
            <AlertTriangle className="w-4 h-4 text-rose-500" />
            <span>Inactivity Alerts</span>
          </Link>
          <Link to="/instructor/courses/new" className="forma-btn-primary !py-2 !px-4 text-xs">
            <Plus className="w-4 h-4" />
            <span>Create Course</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-[16px] bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 glass animate-pulse p-5" />
          ))}
        </div>
      ) : (
        <>
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="glass liquid p-5">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-medium text-[#64748b]">Total Learners</span>
                  <div className="mt-2 text-3xl font-extrabold text-[#182230] tracking-[-0.04em] tabular-nums">
                    {summary?.totalLearners ?? 0}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-[12px] bg-[#e7edfa] flex items-center justify-center text-[#245bd6]">
                  <Users className="w-5 h-5" />
                </div>
              </div>
              <p className="mt-2 text-xs text-[#64748b]">Registered learner accounts</p>
            </div>

            <div className="glass liquid p-5">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-medium text-[#64748b]">Published Courses</span>
                  <div className="mt-2 text-3xl font-extrabold text-[#182230] tracking-[-0.04em] tabular-nums">
                    {summary?.publishedCourses ?? 0}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-[12px] bg-[#e7edfa] flex items-center justify-center text-[#245bd6]">
                  <BookOpen className="w-5 h-5" />
                </div>
              </div>
              <Link
                to="/instructor/courses"
                className="mt-2 text-xs font-semibold text-[#245bd6] inline-flex items-center gap-1 hover:underline"
              >
                <span>Manage catalogue</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="glass liquid p-5">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-medium text-[#64748b]">Completions This Month</span>
                  <div className="mt-2 text-3xl font-extrabold text-[#182230] tracking-[-0.04em] tabular-nums">
                    {summary?.completionsThisMonth ?? 0}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-[12px] bg-[#dcf5e6] flex items-center justify-center text-[#168447]">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              </div>
              <p className="mt-2 text-xs text-[#64748b]">UTC calendar month</p>
            </div>

            <div className="glass liquid p-5">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-medium text-[#64748b]">Learners In Progress</span>
                  <div className="mt-2 text-3xl font-extrabold text-[#182230] tracking-[-0.04em] tabular-nums">
                    {summary?.inProgressLearners ?? 0}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-[12px] bg-amber-100 flex items-center justify-center text-amber-700">
                  <Clock className="w-5 h-5" />
                </div>
              </div>
              <p className="mt-2 text-xs text-[#64748b]">Active course enrollments</p>
            </div>
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
            {/* Completions Last 8 Weeks */}
            <div className="lg:col-span-2 glass p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-bold text-[#182230]">Completions Over Last 8 Weeks</h2>
                  <p className="text-xs text-[#64748b]">Weekly course completions (Monday-aligned UTC)</p>
                </div>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={eightWeeks}>
                    <defs>
                      <linearGradient id="compGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#245bd6" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#245bd6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#dce2ea" />
                    <XAxis dataKey="weekLabel" tick={{ fontSize: 12, fill: '#64748b' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="completions"
                      stroke="#245bd6"
                      strokeWidth={2.5}
                      fill="url(#compGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Progress Breakdown */}
            <div className="glass p-6">
              <h2 className="text-base font-bold text-[#182230]">Progress Breakdown</h2>
              <p className="text-xs text-[#64748b] mb-4">All enrollments across your courses</p>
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
                    <span className="flex items-center gap-2 text-[#64748b]">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: PIE_COLORS[idx] }}
                      />
                      {entry.name}
                    </span>
                    <span className="font-bold text-[#182230] tabular-nums">{entry.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Enrollments by Course */}
          <div className="glass p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-[#182230]">Enrollments by Course</h2>
                <p className="text-xs text-[#64748b]">Learner distribution across your courses</p>
              </div>
              <Link to="/instructor/courses" className="text-xs font-semibold text-[#245bd6] hover:underline">
                View All Courses
              </Link>
            </div>
            {byCourse.length === 0 ? (
              <p className="text-sm text-[#64748b] py-8 text-center">
                No courses yet. Create your first course to start tracking enrollments.
              </p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byCourse}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#dce2ea" />
                    <XAxis dataKey="courseTitle" tick={{ fontSize: 12, fill: '#64748b' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                    <Tooltip />
                    <Bar dataKey="enrollmentCount" name="Enrollments" fill="#245bd6" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Per-Course Health Breakdown */}
          {pulse?.courses?.length > 0 && (
            <div className="glass p-6 mb-6">
              <div className="mb-4">
                <h2 className="text-base font-bold text-[#182230]">Course-by-Course Learner Status</h2>
                <p className="text-xs text-[#64748b]">
                  At-a-glance breakdown of finished, partway through, and gone quiet learners per course
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {pulse.courses.map((c) => (
                  <Link
                    key={c.courseId}
                    to={`/instructor/courses/${c.courseId}`}
                    className="p-4 rounded-[14px] border border-[#dce2ea] bg-white/50 hover:bg-white transition flex flex-col gap-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#182230] truncate">{c.courseTitle}</span>
                      <span className="text-xs font-semibold text-[#64748b] shrink-0">
                        {c.totalLearners} enrolled
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                      <span className="px-2 py-0.5 rounded-full bg-[#dcf5e6] text-[#116b37]">
                        {c.finishedCount} Finished
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
                        {c.partwayCount} Partway
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700">
                        {c.quietCount} Quiet
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Learner Pulse Across All Courses */}
          <LearnerPulseSection
            title="Learner Pulse Across Courses"
            subtitle="See exactly who has finished, who is partway through, and who has gone quiet (14+ days inactive)."
            learners={pulse?.learners || []}
            courses={pulse?.courses || []}
            showCourseColumn
          />
        </>
      )}
    </AppLayout>
  );
}
