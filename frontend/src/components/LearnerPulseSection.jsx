import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, AlertTriangle, CircleDashed, Users } from 'lucide-react';

const QUIET_DAYS_THRESHOLD = 14;

export function classifyEnrollmentPulse(item, nowMs = Date.now()) {
  if (item.pulseCategory) {
    return item;
  }
  let pulseCategory = 'NOT_STARTED';
  let daysQuiet = 0;

  if (item.progressStatus === 'COMPLETED') {
    pulseCategory = 'FINISHED';
  } else if (item.progressStatus === 'IN_PROGRESS') {
    if (item.lastActivityAt) {
      const diffDays = Math.floor((nowMs - new Date(item.lastActivityAt).getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays >= QUIET_DAYS_THRESHOLD) {
        pulseCategory = 'QUIET';
        daysQuiet = diffDays;
      } else {
        pulseCategory = 'PARTWAY';
      }
    } else {
      pulseCategory = 'PARTWAY';
    }
  }

  return { ...item, pulseCategory, daysQuiet };
}

function formatActivity(item) {
  if (item.pulseCategory === 'FINISHED') {
    return item.completedAt
      ? `Finished ${new Date(item.completedAt).toLocaleDateString()}`
      : 'Completed';
  }
  if (item.pulseCategory === 'QUIET') {
    return `${item.daysQuiet}d quiet`;
  }
  if (item.lastActivityAt) {
    const days = Math.max(0, Math.floor((Date.now() - new Date(item.lastActivityAt).getTime()) / (1000 * 60 * 60 * 24)));
    return days === 0 ? 'Active today' : `${days}d ago`;
  }
  return item.enrolledAt ? `Enrolled ${new Date(item.enrolledAt).toLocaleDateString()}` : 'Not started';
}

function PulseBadge({ category }) {
  if (category === 'FINISHED') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#dcf5e6] text-[#116b37]">
        <CheckCircle2 className="w-3.5 h-3.5" /> Finished
      </span>
    );
  }
  if (category === 'PARTWAY') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700">
        <Clock className="w-3.5 h-3.5" /> Partway Through
      </span>
    );
  }
  if (category === 'QUIET') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700">
        <AlertTriangle className="w-3.5 h-3.5" /> Gone Quiet
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
      <CircleDashed className="w-3.5 h-3.5" /> Not Started
    </span>
  );
}

export default function LearnerPulseSection({
  title = 'Learner Progress at a Glance',
  subtitle = 'See who has finished, who is partway through, and who has gone quiet (14+ days inactive).',
  learners = [],
  showCourseColumn = false,
  courses = [],
}) {
  const [filter, setFilter] = useState('ALL');
  const [courseFilter, setCourseFilter] = useState('ALL');

  const normalized = useMemo(() => learners.map((l) => classifyEnrollmentPulse(l)), [learners]);

  const scoped = useMemo(() => {
    if (!showCourseColumn || courseFilter === 'ALL') return normalized;
    return normalized.filter((l) => String(l.courseId) === String(courseFilter));
  }, [normalized, showCourseColumn, courseFilter]);

  const counts = useMemo(() => {
    let finished = 0;
    let partway = 0;
    let quiet = 0;
    let notStarted = 0;
    for (const item of scoped) {
      if (item.pulseCategory === 'FINISHED') finished++;
      else if (item.pulseCategory === 'PARTWAY') partway++;
      else if (item.pulseCategory === 'QUIET') quiet++;
      else notStarted++;
    }
    return { total: scoped.length, finished, partway, quiet, notStarted };
  }, [scoped]);

  const filtered = useMemo(() => {
    if (filter === 'ALL') return scoped;
    return scoped.filter((item) => item.pulseCategory === filter);
  }, [scoped, filter]);

  const tabs = [
    { key: 'ALL', label: 'All', count: counts.total, activeClass: 'bg-[#245bd6] text-white' },
    { key: 'FINISHED', label: 'Finished', count: counts.finished, activeClass: 'bg-[#116b37] text-white' },
    { key: 'PARTWAY', label: 'Partway Through', count: counts.partway, activeClass: 'bg-amber-600 text-white' },
    { key: 'QUIET', label: 'Gone Quiet', count: counts.quiet, activeClass: 'bg-rose-600 text-white' },
    { key: 'NOT_STARTED', label: 'Not Started', count: counts.notStarted, activeClass: 'bg-slate-700 text-white' },
  ];

  return (
    <div className="glass p-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4">
        <div>
          <h2 className="text-base font-bold text-[#182230]">{title}</h2>
          <p className="text-xs text-[#64748b] mt-0.5">{subtitle}</p>
        </div>

        {showCourseColumn && courses.length > 0 && (
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            aria-label="Filter by course"
            className="h-9 px-3 rounded-[12px] border border-[#cbd5e1] bg-[#f7f9fc] text-xs font-medium text-[#182230]"
          >
            <option value="ALL">All Courses ({courses.length})</option>
            {courses.map((c) => (
              <option key={c.courseId} value={c.courseId}>
                {c.courseTitle}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`px-3 py-1.5 rounded-[11px] text-xs font-semibold transition inline-flex items-center gap-1.5 ${
              filter === tab.key
                ? `${tab.activeClass} shadow-sm`
                : 'bg-white/60 border border-[#dce2ea] text-[#182230] hover:bg-white'
            }`}
          >
            <span>{tab.label}</span>
            <span className="opacity-80 tabular-nums">({tab.count})</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="py-8 text-center text-sm text-[#64748b]">
          <Users className="w-7 h-7 mx-auto mb-2 opacity-50" />
          No learners match this filter.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#dce2ea] text-[11px] font-bold uppercase tracking-wider text-[#64748b]">
                <th className="py-2.5 pr-4">Learner</th>
                {showCourseColumn && <th className="py-2.5 pr-4">Course</th>}
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 pr-4 min-w-[160px]">Progress</th>
                <th className="py-2.5 text-right">Last Activity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#dce2ea]/60 text-sm">
              {filtered.map((item) => (
                <tr key={item.enrollmentId} className="hover:bg-white/40 transition-colors">
                  <td className="py-3 pr-4">
                    <div className="font-semibold text-[#182230]">{item.learnerName}</div>
                    <div className="text-xs text-[#64748b]">{item.learnerEmail}</div>
                  </td>
                  {showCourseColumn && (
                    <td className="py-3 pr-4">
                      <Link
                        to={`/instructor/courses/${item.courseId}`}
                        className="text-xs font-semibold text-[#245bd6] hover:underline"
                      >
                        {item.courseTitle}
                      </Link>
                    </td>
                  )}
                  <td className="py-3 pr-4">
                    <PulseBadge category={item.pulseCategory} />
                  </td>
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2.5">
                      <div className="flex-1 h-2 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            item.pulseCategory === 'FINISHED'
                              ? 'bg-[#168447]'
                              : item.pulseCategory === 'QUIET'
                              ? 'bg-rose-500'
                              : 'bg-[#245bd6]'
                          }`}
                          style={{ width: `${item.progressPercent ?? 0}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold text-[#182230] tabular-nums whitespace-nowrap">
                        {item.completedLessons ?? 0}/{item.totalLessons ?? 0} ({item.progressPercent ?? 0}%)
                      </span>
                    </div>
                  </td>
                  <td className="py-3 text-right whitespace-nowrap">
                    <span
                      className={`text-xs font-medium ${
                        item.pulseCategory === 'QUIET' ? 'text-rose-600 font-semibold' : 'text-[#64748b]'
                      }`}
                    >
                      {formatActivity(item)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
