import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Plus,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Archive,
  RotateCcw,
  Send,
} from 'lucide-react';
import AppLayout from '../../components/AppLayout';
import StatusBadge from '../../components/StatusBadge';
import ConfirmDialog from '../../components/ConfirmDialog';
import api from '../../api/client';

export default function CourseManagementPage() {
  const [courses, setCourses] = useState([]);
  const [page, setPage] = useState(0);
  const [size] = useState(10);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortDir, setSortDir] = useState('desc');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [confirmState, setConfirmState] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, size, sortBy, sortDir };
      if (search.trim()) params.search = search.trim();
      if (category) params.category = category;
      if (status) params.status = status;

      const res = await api.get('/courses', { params });
      setCourses(res.data.content || []);
      setTotalElements(res.data.totalElements ?? 0);
      setTotalPages(res.data.totalPages ?? 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load courses.');
    } finally {
      setLoading(false);
    }
  }, [page, size, search, category, status, sortBy, sortDir]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  const handleLifecycleAction = async () => {
    if (!confirmState) return;
    setActionLoading(true);
    setError('');
    setFeedback('');
    try {
      await api.post(`/courses/${confirmState.courseId}/${confirmState.action}`);
      setFeedback(`Course ${confirmState.action}ed successfully.`);
      setConfirmState(null);
      fetchCourses();
    } catch (err) {
      setError(err.response?.data?.message || `Failed to ${confirmState.action} course.`);
      setConfirmState(null);
    } finally {
      setActionLoading(false);
    }
  };

  const handleExportCsv = async (courseId) => {
    try {
      const res = await api.get(`/courses/${courseId}/progress.csv`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `course-${courseId}-progress.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to export CSV.');
    }
  };

  return (
    <AppLayout breadcrumb="Courses">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#0b1c30] tracking-tight">Course Management</h1>
          <p className="text-sm text-[#434655] mt-1">
            Create, monitor, publish, and manage your training courses and lessons.
          </p>
        </div>
        <Link
          to="/instructor/courses/new"
          className="h-9 px-4 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-semibold inline-flex items-center gap-1.5 shadow-sm transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Create Course</span>
        </Link>
      </div>

      {error && (
        <div className="mb-4 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}
      {feedback && (
        <div className="mb-4 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-700">
          {feedback}
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-sm mb-5 flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#737686] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            placeholder="Search courses by title or description..."
            className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#eff4ff] text-sm text-[#0b1c30] placeholder:text-[#737686] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(0);
            }}
            className="h-9 px-3 rounded-lg bg-[#eff4ff] text-sm text-[#0b1c30] outline-none cursor-pointer"
          >
            <option value="">All Categories</option>
            <option value="Engineering">Engineering</option>
            <option value="Security">Security</option>
            <option value="Leadership">Leadership</option>
            <option value="Product">Product</option>
            <option value="Operations">Operations</option>
          </select>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(0);
            }}
            className="h-9 px-3 rounded-lg bg-[#eff4ff] text-sm text-[#0b1c30] outline-none cursor-pointer"
          >
            <option value="">All Statuses</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Archived</option>
          </select>

          <select
            value={`${sortBy}:${sortDir}`}
            onChange={(e) => {
              const [sb, sd] = e.target.value.split(':');
              setSortBy(sb);
              setSortDir(sd);
              setPage(0);
            }}
            className="h-9 px-3 rounded-lg bg-[#eff4ff] text-sm text-[#0b1c30] outline-none cursor-pointer"
          >
            <option value="createdAt:desc">Newest First</option>
            <option value="createdAt:asc">Oldest First</option>
            <option value="title:asc">Title (A–Z)</option>
            <option value="title:desc">Title (Z–A)</option>
            <option value="enrollmentCount:desc">Most Enrolled</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 h-10">
                <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#4d556b]">Course</th>
                <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#4d556b]">Category</th>
                <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#4d556b]">Status</th>
                <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#4d556b]">Lessons</th>
                <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#4d556b]">Enrolled</th>
                <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#4d556b] text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-[#434655]">
                    Loading courses...
                  </td>
                </tr>
              ) : courses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-[#434655]">
                    No courses match your filters.
                  </td>
                </tr>
              ) : (
                courses.map((course) => (
                  <tr key={course.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3.5">
                      <Link
                        to={`/instructor/courses/${course.id}`}
                        className="font-semibold text-sm text-[#0b1c30] hover:text-[#2563eb] transition-colors"
                      >
                        {course.title}
                      </Link>
                      <p className="text-xs text-[#434655] line-clamp-1 max-w-md mt-0.5">{course.description}</p>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-[#434655]">{course.category}</td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={course.status} />
                    </td>
                    <td className="px-4 py-3.5 text-sm text-[#0b1c30] tabular-nums">{course.lessonCount}</td>
                    <td className="px-4 py-3.5 text-sm text-[#0b1c30] tabular-nums">{course.enrollmentCount}</td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          to={`/instructor/courses/${course.id}`}
                          className="h-8 px-2.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-[#0b1c30] inline-flex items-center gap-1"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Manage</span>
                        </Link>
                        {course.status === 'DRAFT' && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                courseId: course.id,
                                action: 'publish',
                                title: 'Publish Course',
                                message: `Publish "${course.title}" so learners can enroll?`,
                              })
                            }
                            className="h-8 px-2.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Publish</span>
                          </button>
                        )}
                        {course.status === 'PUBLISHED' && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                courseId: course.id,
                                action: 'archive',
                                title: 'Archive Course',
                                message: `Archive "${course.title}"? Existing learners keep access, but new enrollments are blocked.`,
                              })
                            }
                            className="h-8 px-2.5 rounded-md border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-700 inline-flex items-center gap-1"
                          >
                            <Archive className="w-3.5 h-3.5" />
                            <span>Archive</span>
                          </button>
                        )}
                        {course.status === 'ARCHIVED' && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                courseId: course.id,
                                action: 'restore',
                                title: 'Restore Course',
                                message: `Restore "${course.title}" back to Published status?`,
                              })
                            }
                            className="h-8 px-2.5 rounded-md border border-slate-200 hover:bg-slate-100 text-xs font-medium text-[#004ac6] inline-flex items-center gap-1"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Restore</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleExportCsv(course.id)}
                          title="Export Progress CSV"
                          className="h-8 w-8 rounded-md border border-slate-200 hover:bg-slate-50 text-slate-600 inline-flex items-center justify-center"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-[#434655]">
          <span className="tabular-nums">
            Showing page {totalPages === 0 ? 0 : page + 1} of {totalPages} ({totalElements} total)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="h-8 px-2.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              disabled={page + 1 >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="h-8 px-2.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={!!confirmState}
        title={confirmState?.title || ''}
        message={confirmState?.message || ''}
        confirmLabel="Confirm"
        loading={actionLoading}
        onConfirm={handleLifecycleAction}
        onCancel={() => setConfirmState(null)}
      />
    </AppLayout>
  );
}
