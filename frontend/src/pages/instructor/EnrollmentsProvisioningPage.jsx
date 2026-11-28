import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { UserPlus, Users, Download, AlertCircle } from 'lucide-react';
import AppLayout from '../../components/AppLayout';
import StatusBadge from '../../components/StatusBadge';
import api from '../../api/client';

export default function EnrollmentsProvisioningPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState(searchParams.get('courseId') || '');
  const [enrollments, setEnrollments] = useState([]);

  const [singleEmail, setSingleEmail] = useState('');
  const [bulkEmailsText, setBulkEmailsText] = useState('');
  const [bulkResults, setBulkResults] = useState([]);

  const [loading, setLoading] = useState(false);
  const [submittingSingle, setSubmittingSingle] = useState(false);
  const [submittingBulk, setSubmittingBulk] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    api.get('/courses', { params: { size: 50, sortBy: 'title', sortDir: 'asc' } })
      .then((res) => {
        const list = res.data.content || [];
        setCourses(list);
        if (!selectedCourseId && list.length > 0) {
          const published = list.find((c) => c.status === 'PUBLISHED') || list[0];
          setSelectedCourseId(String(published.id));
        }
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load courses.'));
  }, []);

  const loadEnrollments = useCallback(async () => {
    if (!selectedCourseId) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/courses/${selectedCourseId}/enrollments`);
      setEnrollments(res.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load enrollments.');
    } finally {
      setLoading(false);
    }
  }, [selectedCourseId]);

  useEffect(() => {
    loadEnrollments();
  }, [loadEnrollments]);

  const handleCourseChange = (id) => {
    setSelectedCourseId(id);
    setBulkResults([]);
    setFeedback('');
    setError('');
    setSearchParams(id ? { courseId: id } : {});
  };

  const handleSingleEnroll = async (e) => {
    e.preventDefault();
    if (!selectedCourseId) return;
    setSubmittingSingle(true);
    setError('');
    setFeedback('');
    try {
      await api.post(`/courses/${selectedCourseId}/enrollments`, { email: singleEmail });
      setFeedback(`Enrolled ${singleEmail} successfully.`);
      setSingleEmail('');
      loadEnrollments();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to enroll learner.');
    } finally {
      setSubmittingSingle(false);
    }
  };

  const handleBulkEnroll = async (e) => {
    e.preventDefault();
    if (!selectedCourseId) return;
    const emails = bulkEmailsText
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (emails.length === 0) {
      setError('Please enter at least one email address.');
      return;
    }

    setSubmittingBulk(true);
    setError('');
    setFeedback('');
    try {
      const res = await api.post(`/courses/${selectedCourseId}/enrollments/bulk`, { emails });
      setBulkResults(res.data || []);
      setFeedback('Bulk enrollment processed. See per-address results below.');
      loadEnrollments();
    } catch (err) {
      setError(err.response?.data?.message || 'Bulk enrollment failed.');
    } finally {
      setSubmittingBulk(false);
    }
  };

  const handleExportCsv = async () => {
    if (!selectedCourseId) return;
    try {
      const res = await api.get(`/courses/${selectedCourseId}/progress.csv`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `course-${selectedCourseId}-progress.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to export CSV.');
    }
  };

  return (
    <AppLayout breadcrumb="Enrollments">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#0b1c30] tracking-tight">Enrollments &amp; Provisioning</h1>
          <p className="text-sm text-[#434655] mt-1">
            Enroll individual learners, bulk-provision cohorts by email, and export progress reports.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={selectedCourseId}
            onChange={(e) => handleCourseChange(e.target.value)}
            className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm text-[#0b1c30] font-medium"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title} ({c.status})
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!selectedCourseId}
            onClick={handleExportCsv}
            className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-[#0b1c30] inline-flex items-center gap-1.5 disabled:opacity-40"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3.5 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-2 text-sm text-rose-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
      {feedback && (
        <div className="mb-4 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-700">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Single Enroll */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-3">
            <UserPlus className="w-4 h-4 text-[#004ac6]" />
            <h2 className="text-base font-semibold text-[#0b1c30]">Single Learner Enrollment</h2>
          </div>
          <p className="text-xs text-[#434655] mb-4">
            Enroll an existing learner account into the selected published course.
          </p>
          <form onSubmit={handleSingleEnroll} className="flex gap-2">
            <input
              type="email"
              required
              value={singleEmail}
              onChange={(e) => setSingleEmail(e.target.value)}
              placeholder="learner@company.com"
              className="flex-1 h-9 px-3 rounded-lg border border-slate-300 text-sm text-[#0b1c30] focus:border-[#2563eb] focus:outline-none"
            />
            <button
              type="submit"
              disabled={submittingSingle || !selectedCourseId}
              className="h-9 px-4 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-semibold disabled:opacity-60"
            >
              {submittingSingle ? 'Enrolling...' : 'Enroll'}
            </button>
          </form>
        </div>

        {/* Bulk Enroll */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-3">
            <Users className="w-4 h-4 text-[#004ac6]" />
            <h2 className="text-base font-semibold text-[#0b1c30]">Bulk Email Provisioning</h2>
          </div>
          <p className="text-xs text-[#434655] mb-3">
            Paste email addresses separated by commas or newlines. Each address reports its own outcome.
          </p>
          <form onSubmit={handleBulkEnroll} className="flex flex-col gap-3">
            <textarea
              rows={3}
              value={bulkEmailsText}
              onChange={(e) => setBulkEmailsText(e.target.value)}
              placeholder="alice@company.com&#10;bob@company.com&#10;unknown@company.com"
              className="w-full p-3 rounded-lg border border-slate-300 text-sm text-[#0b1c30] focus:border-[#2563eb] focus:outline-none"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submittingBulk || !selectedCourseId}
                className="h-9 px-4 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-semibold disabled:opacity-60"
              >
                {submittingBulk ? 'Processing...' : 'Run Bulk Enrollment'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Bulk Results */}
      {bulkResults.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 mb-6">
          <h3 className="text-sm font-semibold text-[#0b1c30] mb-3">Bulk Enrollment Results</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {bulkResults.map((r, i) => (
              <div key={i} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-xs font-medium text-[#0b1c30] truncate mr-2">{r.email}</span>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Enrolled Roster Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#0b1c30]">Course Roster</h2>
          <span className="text-xs text-[#434655] tabular-nums">{enrollments.length} enrolled</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 h-10">
                <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#4d556b]">Learner</th>
                <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#4d556b]">Email</th>
                <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#4d556b]">Status</th>
                <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#4d556b]">Lessons</th>
                <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#4d556b]">Last Activity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-[#434655]">Loading roster...</td>
                </tr>
              ) : enrollments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-[#434655]">No learners enrolled yet.</td>
                </tr>
              ) : (
                enrollments.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-sm font-medium text-[#0b1c30]">{e.learnerName}</td>
                    <td className="px-4 py-3 text-sm text-[#434655]">{e.learnerEmail}</td>
                    <td className="px-4 py-3"><StatusBadge status={e.progressStatus} /></td>
                    <td className="px-4 py-3 text-sm text-[#0b1c30] tabular-nums">
                      {e.completedLessons} / {e.totalLessons}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#434655] tabular-nums">
                      {e.lastActivityAt ? new Date(e.lastActivityAt).toLocaleString() : '—'}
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
