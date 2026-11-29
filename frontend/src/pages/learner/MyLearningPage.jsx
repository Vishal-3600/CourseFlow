import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  ArrowRight,
  PlayCircle,
  CheckCircle2,
  Clock,
  BookOpen,
  ArrowUpRight,
} from 'lucide-react';
import AppLayout from '../../components/AppLayout';
import StatusBadge from '../../components/StatusBadge';
import api from '../../api/client';

const COVER_THEMES = [
  'bg-[#dce7fb] text-[#234a94]',
  'bg-[#dceee5] text-[#226648]',
  'bg-[#e7e1f5] text-[#5c438b]',
];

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
  const completedCourses = enrollments.filter((e) => e.progressStatus === 'COMPLETED').length;
  const inProgressCourses = enrollments.filter((e) => e.progressStatus === 'IN_PROGRESS').length;
  const totalLessonsCompleted = enrollments.reduce((sum, e) => sum + (e.completedLessons || 0), 0);
  const resumeTarget =
    enrollments.find((e) => e.progressStatus === 'IN_PROGRESS') || enrollments[0];

  return (
    <AppLayout breadcrumb="My Learning">
      {/* Forma Hero Banner */}
      <section className="glass p-6 sm:p-8 grid grid-cols-1 md:grid-cols-[1fr_210px] gap-6 items-center bg-[#f8faff]/90 mb-6">
        <div>
          <div className="text-[11px] font-bold tracking-[1.8px] text-[#245bd6] uppercase mb-3">
            YOUR LEARNING JOURNEY
          </div>
          <h1 className="text-3xl sm:text-[38px] font-extrabold text-[#182230] tracking-[-0.04em] leading-[1.1]">
            Learn with purpose.
            <br />
            Progress every day.
          </h1>
          <p className="text-sm text-[#64748b] mt-3 mb-5 max-w-xl leading-relaxed">
            Welcome back! Continue your enrolled courses, watch lessons, open PDFs, and submit assignments cleanly.
          </p>
          {resumeTarget ? (
            <Link to={`/learner/learn/${resumeTarget.courseId}`} className="forma-btn-primary">
              <PlayCircle className="w-4 h-4" />
              <span>Resume Learning</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <Link to="/learner/catalogue" className="forma-btn-primary">
              <BookOpen className="w-4 h-4" />
              <span>Browse Catalogue</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>

        <div className="hidden md:grid place-items-center">
          <div className="w-40 h-40 rounded-full border border-[#cbd8f0] grid place-items-center shadow-[0_0_0_14px_#e8eefb80,0_0_0_28px_#edf2fc70]">
            <div className="w-24 h-24 rounded-[26px] bg-[#e1eaff] text-[#245bd6] grid place-items-center -rotate-12 border border-white shadow-[8px_12px_25px_#5474b62b,inset_0_2px_3px_white]">
              <GraduationCap className="w-12 h-12" />
            </div>
          </div>
        </div>
      </section>

      {/* 4 Stat Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
        {[
          { label: 'Enrolled courses', value: enrollments.length, sub: 'Your active courses', icon: BookOpen },
          { label: 'Completed lessons', value: totalLessonsCompleted, sub: 'Across all enrollments', icon: CheckCircle2 },
          { label: 'In progress', value: inProgressCourses, sub: 'Currently studying', icon: Clock },
          { label: 'Completed courses', value: completedCourses, sub: '100% finished', icon: GraduationCap },
        ].map((s) => (
          <article key={s.label} className="glass liquid p-5">
            <div className="flex items-center justify-between text-xs text-[#64748b]">
              <span>{s.label}</span>
              <div className="w-9 h-9 rounded-[12px] bg-[#e7edfa] text-[#245bd6] grid place-items-center">
                <s.icon className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-extrabold text-[#182230] tracking-[-0.04em] mt-3 mb-1 tabular-nums">
              {s.value}
            </div>
            <p className="text-xs text-[#64748b]">{s.sub}</p>
          </article>
        ))}
      </section>

      {/* Section Header + Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <h2 className="text-xl font-bold text-[#182230] tracking-[-0.02em]">My enrolled courses</h2>
        <Link to="/learner/catalogue" className="forma-btn !py-2 !px-3.5 text-xs self-start">
          <span>Explore Catalogue</span>
          <ArrowUpRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="forma-tabs mb-6 w-fit max-w-full">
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
            className={`forma-tab ${filter === tab.key ? 'active' : ''}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-4 p-3.5 rounded-[14px] bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="glass p-8 text-center text-sm text-[#64748b]">Loading your courses...</div>
      ) : filtered.length === 0 ? (
        <div className="glass p-12 text-center">
          <GraduationCap className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <p className="text-sm text-[#64748b]">No courses in this view yet.</p>
          <Link to="/learner/catalogue" className="forma-btn-primary mt-4">
            <span>Browse Course Catalogue</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((enrollment, idx) => {
            const pct =
              enrollment.totalLessons > 0
                ? Math.round((enrollment.completedLessons / enrollment.totalLessons) * 100)
                : 0;
            const theme = COVER_THEMES[idx % COVER_THEMES.length];

            return (
              <article key={enrollment.id} className="glass liquid p-3 flex flex-col justify-between">
                <div>
                  <div className={`h-36 rounded-[16px] p-5 relative overflow-hidden ${theme}`}>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] tracking-[2px] font-bold uppercase opacity-80">
                        ENROLLED COURSE
                      </span>
                      <StatusBadge status={enrollment.progressStatus} />
                    </div>
                    <div className="text-xl font-extrabold tracking-[-0.03em] mt-3 line-clamp-2 max-w-[85%]">
                      {enrollment.courseTitle}
                    </div>
                    <div className="absolute right-4 bottom-0 text-[72px] font-extrabold opacity-15 tracking-[-4px] leading-none select-none">
                      {enrollment.courseTitle?.slice(0, 2).toUpperCase()}
                    </div>
                  </div>

                  <div className="px-2 pt-4">
                    <div className="flex items-center justify-between text-xs text-[#64748b] mb-3">
                      <span className="tabular-nums">
                        {enrollment.completedLessons} / {enrollment.totalLessons} lessons
                      </span>
                      <span className="tabular-nums">
                        {enrollment.lastActivityAt
                          ? `Active ${new Date(enrollment.lastActivityAt).toLocaleDateString()}`
                          : `Enrolled ${new Date(enrollment.enrolledAt).toLocaleDateString()}`}
                      </span>
                    </div>

                    <div className="flex justify-between text-xs mb-2">
                      <span className="text-[#64748b]">Course progress</span>
                      <strong className="text-[#182230] tabular-nums">{pct}%</strong>
                    </div>
                    <div className="forma-progress">
                      <span
                        style={{
                          width: `${pct}%`,
                          background: enrollment.progressStatus === 'COMPLETED' ? '#168447' : undefined,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="px-2 pb-2 pt-4">
                  <Link to={`/learner/learn/${enrollment.courseId}`} className="forma-btn-primary w-full">
                    <span>
                      {enrollment.progressStatus === 'NOT_STARTED'
                        ? 'Start Learning'
                        : enrollment.progressStatus === 'COMPLETED'
                        ? 'Review Course'
                        : 'Continue Learning'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </AppLayout>
  );
}
