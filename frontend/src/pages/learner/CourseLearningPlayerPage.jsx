import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Play,
  MessageSquare,
  Send,
  Award,
  FileText,
  ExternalLink,
  ClipboardList,
  Upload,
  Download,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import AppLayout from '../../components/AppLayout';
import StatusBadge from '../../components/StatusBadge';
import api, { resolveMediaUrl } from '../../api/client';

export default function CourseLearningPlayerPage() {
  const { courseId } = useParams();
  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [enrollment, setEnrollment] = useState(null);
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');

  // Distraction-free layout controls
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [lessonsHidden, setLessonsHidden] = useState(false);
  const [liveWatchPercent, setLiveWatchPercent] = useState(0);
  const lastSyncedPercentRef = useRef(-1);

  // Submissions keyed by lessonId (only the logged-in learner's own submissions)
  const [submissionsByLesson, setSubmissionsByLesson] = useState({});
  const [submissionText, setSubmissionText] = useState('');
  const [submissionFile, setSubmissionFile] = useState(null);
  const [submittingAssignment, setSubmittingAssignment] = useState(false);
  const [assignmentFeedback, setAssignmentFeedback] = useState('');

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

      if (myEnrollment) {
        const subRes = await api.get(`/enrollments/${myEnrollment.id}/submissions`);
        const map = {};
        (subRes.data || []).forEach((s) => {
          map[s.lessonId] = s;
        });
        setSubmissionsByLesson(map);
      }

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

  useEffect(() => {
    if (!selectedLesson || !enrollment) return;
    const savedPct =
      enrollment.lessonWatchProgress?.[selectedLesson.id] ??
      ((enrollment.completedLessonIds || []).includes(selectedLesson.id) ? 100 : 0);
    setLiveWatchPercent(savedPct);
    lastSyncedPercentRef.current = savedPct;
  }, [selectedLesson?.id, enrollment?.id]);

  const completedIds = enrollment?.completedLessonIds || [];
  const isCompleted = (lessonId) => completedIds.includes(lessonId);

  const handleStartLesson = async (lesson) => {
    setSelectedLesson(lesson);
    setAssignmentFeedback('');
    setSubmissionText('');
    setSubmissionFile(null);
    const savedPct = enrollment?.lessonWatchProgress?.[lesson.id] ?? (isCompleted(lesson.id) ? 100 : 0);
    setLiveWatchPercent(savedPct);
    lastSyncedPercentRef.current = savedPct;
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

  const syncWatchProgress = async (pct) => {
    if (!enrollment || !selectedLesson) return;
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    if (clamped <= lastSyncedPercentRef.current && clamped < 100) return;
    lastSyncedPercentRef.current = clamped;
    try {
      const res = await api.post(`/enrollments/${enrollment.id}/lessons/${selectedLesson.id}/progress`, {
        watchedPercent: clamped,
      });
      setEnrollment(res.data);
    } catch {
      // ignore transient progress sync errors
    }
  };

  const handleVideoTimeUpdate = (e) => {
    const video = e.currentTarget;
    if (!video.duration || !selectedLesson) return;
    const pct = Math.min(100, Math.floor((video.currentTime / video.duration) * 100));
    const savedPct = enrollment?.lessonWatchProgress?.[selectedLesson.id] ?? 0;
    const effectivePct = Math.max(pct, savedPct, liveWatchPercent);
    setLiveWatchPercent(effectivePct);
    if (effectivePct - lastSyncedPercentRef.current >= 5) {
      syncWatchProgress(effectivePct);
    }
  };

  const handleVideoEnded = () => {
    setLiveWatchPercent(100);
    syncWatchProgress(100);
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

  const handleSubmitAssignment = async (e) => {
    e.preventDefault();
    if (!enrollment || !selectedLesson) return;
    setSubmittingAssignment(true);
    setError('');
    setAssignmentFeedback('');
    try {
      const formData = new FormData();
      if (submissionText.trim()) formData.append('submissionText', submissionText.trim());
      if (submissionFile) formData.append('file', submissionFile);

      const res = await api.post(
        `/enrollments/${enrollment.id}/lessons/${selectedLesson.id}/submit`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      setSubmissionsByLesson((prev) => ({
        ...prev,
        [selectedLesson.id]: res.data,
      }));
      setSubmissionText('');
      setSubmissionFile(null);
      setAssignmentFeedback('Your assignment has been submitted to your instructor.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit assignment.');
    } finally {
      setSubmittingAssignment(false);
    }
  };

  const handleDownloadOwnSubmission = async (sub) => {
    try {
      const res = await api.get(`/submissions/${sub.id}/file`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', sub.fileName || `submission-${sub.id}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to download file.');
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

  const currentSubmission = selectedLesson ? submissionsByLesson[selectedLesson.id] : null;

  return (
    <AppLayout
      breadcrumb={course?.title || 'Learning Player'}
      sidebarCollapsed={sidebarCollapsed}
      onToggleSidebar={setSidebarCollapsed}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <Link
          to="/learner/my-learning"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#434655] hover:text-[#0b1c30]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to My Learning</span>
        </Link>

        <div className="flex items-center gap-3">
          {enrollment && (
            <>
              <StatusBadge status={enrollment.progressStatus} />
              <span className="text-xs font-semibold text-[#0b1c30] tabular-nums">
                {enrollment.completedLessons} / {enrollment.totalLessons} lessons completed
              </span>
            </>
          )}

          {/* Arrow button to hide/show Course Lessons on the right */}
          {enrollment && (
            <button
              type="button"
              onClick={() => setLessonsHidden((prev) => !prev)}
              title={lessonsHidden ? 'Show Course Lessons' : 'Hide Course Lessons'}
              className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0b1c30] inline-flex items-center gap-1 shadow-sm transition-colors"
            >
              {lessonsHidden ? (
                <>
                  <ChevronLeft className="w-4 h-4 text-[#004ac6]" />
                  <span>Show Lessons</span>
                </>
              ) : (
                <>
                  <span>Hide Lessons</span>
                  <ChevronRight className="w-4 h-4 text-[#004ac6]" />
                </>
              )}
            </button>
          )}
        </div>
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT SIDE: Video, PDF, Lesson Content, Assignment & Discussion */}
          <div className={`${lessonsHidden ? 'lg:col-span-12' : 'lg:col-span-8'} flex flex-col gap-6 transition-all duration-200`}>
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
              <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-6 sm:p-8 flex flex-col gap-6">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#004ac6]">
                    Lesson {lessons.findIndex((l) => l.id === selectedLesson.id) + 1} of {lessons.length}
                  </span>
                  <h1 className="mt-1 text-2xl font-bold text-[#0b1c30]">{selectedLesson.title}</h1>
                </div>

                {/* Video Player — clicking or playing collapses the left sidebar to icons only */}
                {selectedLesson.videoUrl && (
                  <div
                    onClick={() => setSidebarCollapsed(true)}
                    className="rounded-xl overflow-hidden bg-black border border-slate-200"
                  >
                    <video
                      controls
                      onPlay={() => setSidebarCollapsed(true)}
                      onTimeUpdate={handleVideoTimeUpdate}
                      onPause={(e) => {
                        if (e.currentTarget.duration) {
                          const pct = Math.floor((e.currentTarget.currentTime / e.currentTarget.duration) * 100);
                          syncWatchProgress(Math.max(pct, liveWatchPercent));
                        }
                      }}
                      onEnded={handleVideoEnded}
                      src={resolveMediaUrl(selectedLesson.videoUrl)}
                      className="w-full max-h-[540px]"
                    />
                  </div>
                )}

                {/* PDF Resource */}
                {selectedLesson.pdfUrl && (
                  <div className="p-4 rounded-xl bg-[#eff4ff] border border-[#dbe1ff] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <FileText className="w-5 h-5 text-[#004ac6]" />
                      <div>
                        <p className="text-sm font-semibold text-[#0b1c30]">Lesson PDF Material</p>
                        <p className="text-xs text-[#434655]">Open or download the attached PDF resource.</p>
                      </div>
                    </div>
                    <a
                      href={resolveMediaUrl(selectedLesson.pdfUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="h-9 px-3.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open PDF</span>
                    </a>
                  </div>
                )}

                <div className="max-w-[68ch] text-sm text-[#334155] leading-relaxed whitespace-pre-wrap">
                  {selectedLesson.content}
                </div>

                {/* Assignment Section */}
                {selectedLesson.assignmentTitle && (
                  <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col gap-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <ClipboardList className="w-5 h-5 text-[#004ac6] shrink-0 mt-0.5" />
                        <div>
                          <h2 className="text-base font-bold text-[#0b1c30]">
                            Assignment: {selectedLesson.assignmentTitle}
                          </h2>
                          {selectedLesson.assignmentDescription && (
                            <p className="mt-1 text-sm text-[#434655] whitespace-pre-wrap">
                              {selectedLesson.assignmentDescription}
                            </p>
                          )}
                        </div>
                      </div>
                      {currentSubmission && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Submitted
                        </span>
                      )}
                    </div>

                    {assignmentFeedback && (
                      <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
                        {assignmentFeedback}
                      </div>
                    )}

                    {currentSubmission ? (
                      <div className="p-4 rounded-lg bg-white border border-emerald-200 flex flex-col gap-2">
                        <p className="text-xs font-semibold text-emerald-700">
                          You submitted this assignment on {new Date(currentSubmission.submittedAt).toLocaleString()} (visible only to your instructor).
                        </p>
                        {currentSubmission.submissionText && (
                          <p className="text-sm text-[#334155] bg-slate-50 p-2.5 rounded border border-slate-100 whitespace-pre-wrap">
                            {currentSubmission.submissionText}
                          </p>
                        )}
                        {currentSubmission.hasFile && (
                          <div>
                            <button
                              type="button"
                              onClick={() => handleDownloadOwnSubmission(currentSubmission)}
                              className="h-8 px-3 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#004ac6] inline-flex items-center gap-1.5"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Your Uploaded File: {currentSubmission.fileName}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <form onSubmit={handleSubmitAssignment} className="flex flex-col gap-3">
                        <textarea
                          rows={3}
                          value={submissionText}
                          onChange={(e) => setSubmissionText(e.target.value)}
                          placeholder="Write your assignment answer or notes..."
                          className="w-full p-3 rounded-lg border border-slate-300 bg-white text-sm text-[#0b1c30] focus:border-[#2563eb] focus:outline-none"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-[#0b1c30] cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            <span>{submissionFile ? submissionFile.name : 'Attach File (PDF, DOC, ZIP, Image)'}</span>
                            <input
                              type="file"
                              accept=".pdf,.doc,.docx,.txt,.zip,.png,.jpg,.jpeg"
                              onChange={(e) => setSubmissionFile(e.target.files?.[0] || null)}
                              className="hidden"
                            />
                          </label>
                          <button
                            type="submit"
                            disabled={submittingAssignment}
                            className="h-9 px-4 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>{submittingAssignment ? 'Submitting...' : 'Submit Assignment'}</span>
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}

                <div className="pt-4 border-t border-slate-100">
                  {selectedLesson.videoUrl ? (
                    (() => {
                      const pct = isCompleted(selectedLesson.id)
                        ? 100
                        : Math.max(
                            liveWatchPercent,
                            enrollment?.lessonWatchProgress?.[selectedLesson.id] ?? 0
                          );
                      return (
                        <div className="flex flex-col gap-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-[#0b1c30]">
                              {pct >= 100 ? 'Video Watched — Lesson Completed' : 'Video Watch Progress'}
                            </span>
                            <span className={`font-bold tabular-nums ${pct >= 100 ? 'text-emerald-600' : 'text-[#004ac6]'}`}>
                              {pct}%
                            </span>
                          </div>
                          <div className="w-full h-2.5 rounded-full bg-[#eff4ff] overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                pct >= 100 ? 'bg-emerald-500' : 'bg-[#2563eb]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })()
                  ) : (
                    <div className="flex items-center justify-end">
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
                  )}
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

          {/* RIGHT SIDE: Course Lessons Panel (hideable via arrow button) */}
          {!lessonsHidden && (
            <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200/80 shadow-sm p-4 h-fit lg:sticky lg:top-20">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-[#0b1c30]">Course Lessons</h2>
                <button
                  type="button"
                  onClick={() => setLessonsHidden(true)}
                  title="Hide Course Lessons"
                  className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-col gap-1.5">
                {lessons.map((lesson, idx) => {
                  const done = isCompleted(lesson.id);
                  const active = selectedLesson?.id === lesson.id;
                  const submitted = Boolean(submissionsByLesson[lesson.id]);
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
                        {submitted && (
                          <span className="text-[10px] font-semibold text-emerald-600">
                            Assignment Submitted
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </AppLayout>
  );
}
