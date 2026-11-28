import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, ArrowRight } from 'lucide-react';
import AppLayout from '../../components/AppLayout';
import StatusBadge from '../../components/StatusBadge';
import api from '../../api/client';

export default function MyLearningPage() {
  const [enrollments, setEnrollments] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/my/enrollments')
      .then((res) => setEnrollments(res.data || []))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load your enrollments.'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = enrollments.filter((e) => filter === 'ALL' || e.progressStatus === filter);

  return (
    <AppLayout breadcrumb="My Learning">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#0b1c30] tracking-tight">My Learning</h1>
          <p className="text-sm text-[#434655] mt-1">
            Track your enrolled courses, lesson completion progress, and resume learning.
          </p>
        </div>
        <Link
          to="/learner/catalogue"
          className="h-9 px-4 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-semibold inline-flex items-center gap-1.5 self-start"
        >
          <span>Browse Catalogue</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2 mb-6 border-b border-slate-200 pb-3">
        {[
          { key: 'ALL', label: 'All Courses' },
          { key: 'IN_PROGRESS', label: 'In Progress' },
          { key: 'NOT_STARTED', label: 'Not Started' },
          { key: 'COMPLETED', label: 'Completed' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`h-8 px-3.5 rounded-full text-xs font-semibold transition-colors ${
              filter === tab.key
                ? 'bg-[#2563eb] text-white'
                : 'bg-white border border-slate-200 text-[#434655] hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-4 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-8 bg-white rounded-xl border border-slate-200 text-center text-sm text-[#434655]">
          Loading your courses...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <GraduationCap className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm text-[#434655]">No courses in this view yet.</p>
          <Link
            to="/learner/catalogue"
            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#004ac6] hover:underline"
          >
            <span>Explore Course Catalogue</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((enrollment) => {
            const pct =
              enrollment.totalLessons > 0
                ? Math.round((enrollment.completedLessons / enrollment.totalLessons) * 100)
                : 0;

            return (
              <div
                key={enrollment.id}
                className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <StatusBadge status={enrollment.progressStatus} />
                    <span className="text-xs font-semibold text-[#0b1c30] tabular-nums">{pct}%</span>
                  </div>
                  <h2 className="text-base font-bold text-[#0b1c30]">{enrollment.courseTitle}</h2>
                  <p className="mt-1 text-xs text-[#434655] tabular-nums">
                    {enrollment.completedLessons} of {enrollment.totalLessons} lessons completed
                  </p>
                  <div className="mt-3 w-full h-2 rounded-full bg-[#eff4ff] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        enrollment.progressStatus === 'COMPLETED' ? 'bg-emerald-500' : 'bg-[#2563eb]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-[#737686] tabular-nums">
                    {enrollment.lastActivityAt
                      ? `Active ${new Date(enrollment.lastActivityAt).toLocaleDateString()}`
                      : `Enrolled ${new Date(enrollment.enrolledAt).toLocaleDateString()}`}
                  </span>
                  <Link
                    to={`/learner/learn/${enrollment.courseId}`}
                    className="h-8 px-3 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <span>
                      {enrollment.progressStatus === 'NOT_STARTED'
                        ? 'Start'
                        : enrollment.progressStatus === 'COMPLETED'
                        ? 'Review'
                        : 'Continue'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AppLayout>
  );
}
