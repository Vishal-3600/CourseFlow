import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { History, MessageSquare, Send, ShieldCheck } from 'lucide-react';
import AppLayout from '../../components/AppLayout';
import api from '../../api/client';

export default function ActivityHistoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState(searchParams.get('courseId') || '');
  const [logs, setLogs] = useState([]);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/courses', { params: { size: 50, sortBy: 'title', sortDir: 'asc' } })
      .then((res) => {
        const list = res.data.content || [];
        setCourses(list);
        if (!selectedCourseId && list.length > 0) {
          setSelectedCourseId(String(list[0].id));
        }
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load courses.'));
  }, []);

  const loadLogs = useCallback(async () => {
    if (!selectedCourseId) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/courses/${selectedCourseId}/activity`);
      setLogs(res.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load activity history.');
    } finally {
      setLoading(false);
    }
  }, [selectedCourseId]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const handleCourseChange = (id) => {
    setSelectedCourseId(id);
    setSearchParams(id ? { courseId: id } : {});
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!comment.trim() || !selectedCourseId) return;
    setPosting(true);
    setError('');
    try {
      await api.post(`/courses/${selectedCourseId}/comments`, { content: comment });
      setComment('');
      loadLogs();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add comment.');
    } finally {
      setPosting(false);
    }
  };

  return (
    <AppLayout breadcrumb="Activity History">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-[#0b1c30] tracking-tight">Immutable Activity History</h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#eff4ff] text-[#004ac6] text-[11px] font-semibold">
              <ShieldCheck className="w-3 h-3" />
              Append-Only
            </span>
          </div>
          <p className="text-sm text-[#434655] mt-1">
            Audit trail of course changes, lifecycle transitions, lesson updates, and comments.
          </p>
        </div>

        <select
          value={selectedCourseId}
          onChange={(e) => handleCourseChange(e.target.value)}
          className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm text-[#0b1c30] font-medium"
        >
          {courses.map((c) => (
            <option key={c.id} value={c.id}>{c.title}</option>
          ))}
        </select>
      </div>

      {error && (
        <div className="mb-4 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Add Comment */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 mb-6">
        <form onSubmit={handleAddComment} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <MessageSquare className="w-4 h-4 text-[#737686] absolute left-3 top-3 pointer-events-none" />
            <input
              type="text"
              required
              maxLength={2000}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Post an instructor note or announcement to this course's activity log..."
              className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 text-sm text-[#0b1c30] focus:border-[#2563eb] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={posting || !selectedCourseId}
            className="h-10 px-4 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            <span>{posting ? 'Posting...' : 'Post Comment'}</span>
          </button>
        </form>
      </div>

      {/* Activity Timeline */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5">
        {loading ? (
          <p className="py-8 text-center text-sm text-[#434655]">Loading activity log...</p>
        ) : logs.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#434655]">No activity recorded for this course yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {logs.map((log) => (
              <div key={log.id} className="py-3.5 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#eff4ff] text-[#004ac6] flex items-center justify-center shrink-0 mt-0.5">
                    {log.action === 'COMMENT_ADDED' ? (
                      <MessageSquare className="w-4 h-4" />
                    ) : (
                      <History className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-[#0b1c30]">
                        {log.action.replaceAll('_', ' ')}
                      </span>
                      <span className="text-xs font-medium text-[#434655]">
                        by {log.actorName || 'System'} ({log.actorRole || 'SYSTEM'})
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-[#0b1c30]">{log.details}</p>
                  </div>
                </div>
                <span className="text-xs text-[#737686] shrink-0 tabular-nums">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
