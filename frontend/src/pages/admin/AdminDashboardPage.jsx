import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Users, BookOpen, GraduationCap, CheckCircle2, Shield, ArrowRight } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import AppLayout from '../../components/AppLayout';
import api from '../../api/client';

const PIE_COLORS = ['#64748B', '#F59E0B', '#168447'];

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/admin/analytics')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load platform analytics.'))
      .finally(() => setLoading(false));
  }, []);

  const pieData = data
    ? [
        { name: 'Not Started', value: data.notStartedEnrollments },
        { name: 'In Progress', value: data.inProgressEnrollments },
        { name: 'Completed', value: data.completedEnrollments },
      ]
    : [];

  return (
    <AppLayout breadcrumb="Platform Analytics">
      <div className="glass p-6 sm:p-7 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold tracking-[1.8px] text-[#245bd6] uppercase mb-1">
            ADMIN CONTROL CENTER
          </div>
          <h1 className="text-3xl font-extrabold text-[#182230] tracking-[-0.04em]">Platform Analytics</h1>
          <p className="text-sm text-[#64748b] mt-1">
            Organization-wide overview of users, instructors, courses, enrollments, and completions.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/admin/users" className="forma-btn-primary !py-2 !px-4 text-xs">
            <Users className="w-4 h-4" />
            <span>Manage Users</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3.5 rounded-[14px] bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 glass animate-pulse" />
          ))}
        </div>
      ) : data ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="glass liquid p-5">
              <div className="flex items-center justify-between text-xs text-[#64748b]">
                <span>Total Users</span>
                <div className="w-9 h-9 rounded-[12px] bg-[#e7edfa] text-[#245bd6] grid place-items-center">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <div className="text-3xl font-extrabold text-[#182230] mt-2 tabular-nums">{data.totalUsers}</div>
              <p className="text-xs text-[#64748b] mt-1 tabular-nums">
                {data.totalInstructors} instructors · {data.totalLearners} students
              </p>
            </div>

            <div className="glass liquid p-5">
              <div className="flex items-center justify-between text-xs text-[#64748b]">
                <span>Total Courses</span>
                <div className="w-9 h-9 rounded-[12px] bg-[#e7edfa] text-[#245bd6] grid place-items-center">
                  <BookOpen className="w-4 h-4" />
                </div>
              </div>
              <div className="text-3xl font-extrabold text-[#182230] mt-2 tabular-nums">{data.totalCourses}</div>
              <p className="text-xs text-[#64748b] mt-1 tabular-nums">
                {data.publishedCourses} published · {data.draftCourses} draft · {data.archivedCourses} archived
              </p>
            </div>

            <div className="glass liquid p-5">
              <div className="flex items-center justify-between text-xs text-[#64748b]">
                <span>Total Enrollments</span>
                <div className="w-9 h-9 rounded-[12px] bg-[#e7edfa] text-[#245bd6] grid place-items-center">
                  <GraduationCap className="w-4 h-4" />
                </div>
              </div>
              <div className="text-3xl font-extrabold text-[#182230] mt-2 tabular-nums">{data.totalEnrollments}</div>
              <p className="text-xs text-[#64748b] mt-1 tabular-nums">
                {data.inProgressEnrollments} currently in progress
              </p>
            </div>

            <div className="glass liquid p-5">
              <div className="flex items-center justify-between text-xs text-[#64748b]">
                <span>Completed Enrollments</span>
                <div className="w-9 h-9 rounded-[12px] bg-[#dcf5e6] text-[#168447] grid place-items-center">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <div className="text-3xl font-extrabold text-[#182230] mt-2 tabular-nums">
                {data.completedEnrollments}
              </div>
              <Link to="/admin/audit" className="text-xs font-semibold text-[#245bd6] inline-flex items-center gap-1 mt-1 hover:underline">
                <span>View Audit Logs</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 glass p-6">
              <h2 className="text-base font-bold text-[#182230] mb-1">Top Courses by Enrollment</h2>
              <p className="text-xs text-[#64748b] mb-4">Platform-wide course adoption</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.topCourses || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#dce2ea" />
                    <XAxis dataKey="courseTitle" tick={{ fontSize: 12, fill: '#64748b' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                    <Tooltip />
                    <Bar dataKey="enrollmentCount" name="Enrollments" fill="#245bd6" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass p-6">
              <h2 className="text-base font-bold text-[#182230] mb-1">Completion Distribution</h2>
              <p className="text-xs text-[#64748b] mb-4">All platform enrollments</p>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={45} outerRadius={72} paddingAngle={3}>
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
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[idx] }} />
                      {entry.name}
                    </span>
                    <span className="font-bold text-[#182230] tabular-nums">{entry.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      ) : null}
    </AppLayout>
  );
}
