import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Play,
  MessageSquare,
  Send,
  Award,
} from 'lucide-react';
import AppLayout from '../../components/AppLayout';
import StatusBadge from '../../components/StatusBadge';
import api from '../../api/client';

export default function CourseLearningPlayerPage() {
  const { courseId } = useParams();
  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [enrollment, setEnrollment] = useState(null);
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [postingComment, setPostingComment] = useState(false);
  const [error, setError] = useState('');

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [cRes, lRes, eRes, aRes] = await Promise.all([
        api.get(`/courses/${courseId}`),
        api.get(`/courses/${courseId}/lessons`),
        api.get('/my/enrollments'),
        api.get(`/courses/${courseId}/activity`),
      ]);
      setCourse(cRes.data);
      const lessonList = lRes.data || [];
      setLessons(lessonList);

      const myEnrollment = (eRes.data || []).find((e) => String(e.courseId) === String(courseId));
      setEnrollment(myEnrollment || null);
      setComments((aRes.data || []).filter((a) => a.action === 'COMMENT_ADDED'));

      if (lessonList.length > 0) {
        setSelectedLesson((prev) => prev || lessonList[0]);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load learning workspace.');
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const completedIds = enrollment?.completedLessonIds || [];
  const isCompleted = (lessonId) => completedIds.includes(lessonId);

  const handleStartLesson = async (lesson) => {
    setSelectedLesson(lesson);
    if (!enrollment || enrollment.progressStatus === 'COMPLETED') return;
    setBusy(true);
    setError('');
    try {
      const res = await api.post(`/enrollments/${enrollment.id}/lessons/${lesson.id}/start`);
      setEnrollment(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not record lesson start.');
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteLesson = async () => {
    if (!enrollment || !selectedLesson) return;
    setBusy(true);
    setError('');
    try {
      const res = await api.post(`/enrollments/${enrollment.id}/lessons/${selectedLesson.id}/complete`);
      setEnrollment(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not complete lesson.');
    } finally {
      setBusy(false);
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setPostingComment(true);
    setError('');
    try {
      const res = await api.post(`/courses/${courseId}/comments`, { content: commentText });
      setComments((prev) => [res.data, ...prev]);
      setCommentText('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to post comment.');
    } finally {
      setPostingComment(false);
    }
  };

  return (
    <AppLayout breadcrumb={course?.title || 'Learning Player'}>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <Link
          to="/learner/my-learning"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#434655] hover:text-[#0b1c30]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to My Learning</span>
        </Link>

        {enrollment && (
          <div className="flex items-center gap-3">
            <StatusBadge status={enrollment.progressStatus} />
            <span className="text-xs font-semibold text-[#0b1c30] tabular-nums">
              {enrollment.completedLessons} / {enrollment.totalLessons} lessons completed
            </span>
          </div>
        )}
      </div>

      {error && (
        <div className="mb-4 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-8 bg-white rounded-xl border border-slate-200 text-sm text-[#434655]">
          Loading course content...
        </div>
      ) : !enrollment ? (
        <div className="p-8 bg-white rounded-xl border border-slate-200 text-center">
          <p className="text-sm text-[#434655]">You are not enrolled in this course.</p>
          <Link to="/learner/catalogue" className="mt-3 inline-block text-sm font-semibold text-[#004ac6] hover:underline">
            Go to Catalogue
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Lesson Navigation Sidebar */}
          <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200/80 shadow-sm p-4 h-fit">
            <h2 className="text-sm font-bold text-[#0b1c30] mb-3">Course Lessons</h2>
            <div className="flex flex-col gap-1.5">
              {lessons.map((lesson, idx) => {
                const done = isCompleted(lesson.id);
                const active = selectedLesson?.id === lesson.id;
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => handleStartLesson(lesson)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg flex items-center gap-3 transition-colors ${
                      active
                        ? 'bg-[#eff4ff] border border-[#2563eb]/30 text-[#004ac6]'
                        : 'hover:bg-slate-50 text-[#0b1c30]'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-300 shrink-0" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold truncate">
                        {idx + 1}. {lesson.title}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Main Reading Canvas & Discussion */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            {enrollment.progressStatus === 'COMPLETED' && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3">
                <Award className="w-6 h-6 text-emerald-600 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-emerald-900">Course Completed!</p>
                  <p className="text-xs text-emerald-700">
                    All active lessons have been completed.
                  </p>
                </div>
              </div>
            )}

            {selectedLesson ? (
              <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-6 sm:p-8">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#004ac6]">
                  Lesson {lessons.findIndex((l) => l.id === selectedLesson.id) + 1} of {lessons.length}
                </span>
                <h1 className="mt-1 text-2xl font-bold text-[#0b1c30]">{selectedLesson.title}</h1>

                <div className="mt-6 max-w-[68ch] text-sm text-[#334155] leading-relaxed whitespace-pre-wrap">
                  {selectedLesson.content}
                </div>

                <div className="mt-8 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  {enrollment.progressStatus !== 'COMPLETED' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleStartLesson(selectedLesson)}
                      className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0b1c30] inline-flex items-center gap-1.5"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Record Progress Activity</span>
                    </button>
                  )}

                  {isCompleted(selectedLesson.id) ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                      <CheckCircle2 className="w-4 h-4" />
                      Lesson Completed
                    </span>
                  ) : enrollment.progressStatus !== 'COMPLETED' ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleCompleteLesson}
                      className="h-9 px-4 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-60"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{busy ? 'Saving...' : 'Mark Lesson Complete'}</span>
                    </button>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-[#434655]">
                This course has no lessons yet.
              </div>
            )}

            {/* Course Comments */}
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-6">
              <div className="flex items-center gap-2 mb-4">
                <MessageSquare className="w-4 h-4 text-[#004ac6]" />
                <h2 className="text-base font-semibold text-[#0b1c30]">Course Discussion</h2>
              </div>

              <form onSubmit={handlePostComment} className="flex gap-2 mb-5">
                <input
                  type="text"
                  required
                  maxLength={2000}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Ask a question or leave a comment..."
                  className="flex-1 h-9 px-3 rounded-lg border border-slate-300 text-sm text-[#0b1c30] focus:border-[#2563eb] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={postingComment}
                  className="h-9 px-3.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Post</span>
                </button>
              </form>

              {comments.length === 0 ? (
                <p className="text-xs text-[#737686]">No comments yet. Start the discussion!</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {comments.map((c) => (
                    <div key={c.id} className="py-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#0b1c30]">
                          {c.actorName} ({c.actorRole})
                        </span>
                        <span className="text-[#737686] tabular-nums">
                          {new Date(c.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-[#334155]">{c.details}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
