import { useState, useEffect, useCallback } from 'react';
import { Search, Archive, RotateCcw } from 'lucide-react';
import AppLayout from '../../components/AppLayout';
import StatusBadge from '../../components/StatusBadge';
import api from '../../api/client';

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const res = await api.get('/admin/courses', { params });
      setCourses(res.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load courses.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const handleModerate = async (courseId, action) => {
    setError('');
    setFeedback('');
    try {
      await api.post(`/admin/courses/${courseId}/${action}`);
      setFeedback(`Course ${action}d successfully.`);
      loadCourses();
    } catch (err) {
      setError(err.response?.data?.message || `Failed to ${action} course.`);
    }
  };

  return (
    <AppLayout breadcrumb="All Courses">
      <div className="mb-6">
        <div className="text-[11px] font-bold tracking-[1.8px] text-[#245bd6] uppercase mb-1">
          PLATFORM OVERSIGHT
        </div>
        <h1 className="text-3xl font-extrabold text-[#182230] tracking-[-0.04em]">All Courses</h1>
        <p className="text-sm text-[#64748b] mt-1">
          Monitor draft, published, and archived courses across all instructors and moderate content.
        </p>
      </div>

      {error && (
        <div className="mb-4 p-3.5 rounded-[14px] bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}
      {feedback && (
        <div className="mb-4 p-3.5 rounded-[14px] bg-[#dcf5e6] border border-[#9bd7b0] text-sm text-[#116b37]">
          {feedback}
        </div>
      )}

      <div className="glass !rounded-[18px] p-4 mb-5 flex flex-col sm:flex-row gap-3">
        <div className="forma-search flex-1">
          <Search className="w-4 h-4 text-[#64748b] shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search course title or instructor..."
            className="w-full bg-transparent text-sm outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 px-3.5 rounded-[13px] bg-[#f7f9fc] border border-[#c7d0de] text-sm outline-none"
        >
          <option value="">All Statuses</option>
          <option value="PUBLISHED">Published</option>
          <option value="DRAFT">Draft</option>
          <option value="ARCHIVED">Archived</option>
        </select>
      </div>

      <div className="glass overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-[#dce2ea] h-10">
                <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">Course</th>
                <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">Instructor</th>
                <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">Status</th>
                <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">Lessons</th>
                <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">Enrolled</th>
                <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#64748b] text-right">Moderation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#dce2ea]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-[#64748b]">Loading courses...</td>
                </tr>
              ) : courses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-[#64748b]">No courses found.</td>
                </tr>
              ) : (
                courses.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 text-sm font-semibold text-[#182230]">{c.title}</td>
                    <td className="px-4 py-3 text-sm text-[#64748b]">{c.instructorName}</td>
                    <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                    <td className="px-4 py-3 text-sm tabular-nums">{c.lessonCount}</td>
                    <td className="px-4 py-3 text-sm tabular-nums">{c.enrollmentCount}</td>
                    <td className="px-4 py-3 text-right">
                      {c.status !== 'ARCHIVED' ? (
                        <button
                          type="button"
                          onClick={() => handleModerate(c.id, 'archive')}
                          className="forma-btn !py-1.5 !px-3 text-xs"
                        >
                          <Archive className="w-3.5 h-3.5" />
                          <span>Archive</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleModerate(c.id, 'restore')}
                          className="forma-btn !py-1.5 !px-3 text-xs"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Restore</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppLayout>
  );
}
