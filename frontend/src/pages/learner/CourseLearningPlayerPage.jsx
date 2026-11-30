import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Play,
  MessageSquare,
  Send,
  Award,
  FileText,
  ExternalLink,
  ClipboardList,
  Upload,
  Download,
  List,
  Sun,
  Moon,
} from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';
import { useTheme } from '../../context/ThemeContext';
import api, { resolveMediaUrl } from '../../api/client';

export default function CourseLearningPlayerPage() {
  const { courseId } = useParams();
  const { dark, toggleTheme } = useTheme();
  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [enrollment, setEnrollment] = useState(null);
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [resourceTab, setResourceTab] = useState('Overview');

  // Curriculum panel toggle (hidden when user clicks "Curriculum")
  const [curriculumOpen, setCurriculumOpen] = useState(true);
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
    setResourceTab('Overview');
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
  const coursePct =
    enrollment?.totalLessons > 0
      ? Math.round((enrollment.completedLessons / enrollment.totalLessons) * 100)
      : 0;

  return (
    <div className="min-h-screen bg-[#edf0f5] p-3 sm:p-5">
      <div className="max-w-[1600px] mx-auto">
        {/* Top Distraction-Free Header (no main left sidebar) */}
        <header className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <Link to="/learner/my-learning" className="forma-btn !py-2 !px-4 text-xs">
            <ArrowLeft className="w-4 h-4" />
            <span>Back to My Learning</span>
          </Link>

          <div className="text-xs sm:text-sm text-[#64748b] font-medium text-center truncate">
            {course?.title || 'Course'} • <span className="tabular-nums">{coursePct}% complete</span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              title={dark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle dark mode"
              className="forma-btn !p-2"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            {enrollment && <StatusBadge status={enrollment.progressStatus} />}
            <button
              type="button"
              onClick={() => setCurriculumOpen((prev) => !prev)}
              className={`forma-btn !py-2 !px-4 text-xs ${
                curriculumOpen ? '!bg-white !border-[#c6d6fb] !text-[#245bd6]' : ''
              }`}
            >
              <List className="w-4 h-4" />
              <span>Curriculum</span>
            </button>
          </div>
        </header>

        {error && (
          <div className="mb-4 p-3.5 rounded-[14px] bg-rose-50 border border-rose-200 text-sm text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="glass p-8 text-center text-sm text-[#64748b]">Loading course content...</div>
        ) : !enrollment ? (
          <div className="glass p-8 text-center">
            <p className="text-sm text-[#64748b]">You are not enrolled in this course.</p>
            <Link to="/learner/catalogue" className="forma-btn-primary mt-4">
              Go to Catalogue
            </Link>
          </div>
        ) : (
          <div
            className={`grid gap-5 items-start ${
              curriculumOpen ? 'grid-cols-1 lg:grid-cols-[310px_minmax(0,1fr)]' : 'grid-cols-1'
            }`}
          >
            {/* LEFT SIDE: Curriculum / Lessons List (toggled by "Curriculum" button) */}
            {curriculumOpen && (
              <aside className="glass p-4 lg:sticky lg:top-5 lg:max-h-[calc(100vh-40px)] overflow-y-auto">
                <div className="px-2 pb-4">
                  <h2 className="text-base font-extrabold text-[#182230] tracking-[-0.02em]">
                    {course?.title}
                  </h2>
                  <div className="forma-progress mt-3 mb-2">
                    <span style={{ width: `${coursePct}%` }} />
                  </div>
                  <p className="text-xs text-[#64748b] tabular-nums">
                    {enrollment.completedLessons} of {enrollment.totalLessons} lessons completed
                  </p>
                </div>

                <div className="flex flex-col gap-1.5">
                  {lessons.map((lesson, idx) => {
                    const done = isCompleted(lesson.id);
                    const active = selectedLesson?.id === lesson.id;
                    const submitted = Boolean(submissionsByLesson[lesson.id]);
                    const num = String(idx + 1).padStart(2, '0');
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => handleStartLesson(lesson)}
                        className={`w-full text-left p-2.5 rounded-[14px] flex items-center gap-3 border transition-all ${
                          active
                            ? 'bg-[#e3ecff] border-[#c5d6fc] text-[#194bbd] shadow-[inset_0_1px_2px_#ffffff]'
                            : 'border-transparent hover:bg-[#e9eef8] text-[#182230]'
                        }`}
                      >
                        <span className="text-xs font-bold text-[#64748b] tabular-nums w-5 shrink-0">
                          {num}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold leading-snug line-clamp-2">{lesson.title}</p>
                          <span className="text-[11px] text-[#64748b] block mt-0.5">
                            {lesson.videoUrl ? 'Video' : 'Lesson'}
                            {lesson.pdfUrl ? ' · PDF' : ''}
                            {submitted ? ' · Submitted ✓' : lesson.assignmentTitle ? ' · Assignment' : ''}
                          </span>
                        </div>
                        <div className="w-8 h-8 rounded-[10px] bg-white/80 border border-[#dce2ea] flex items-center justify-center shrink-0">
                          {done ? (
                            <CheckCircle2 className="w-4 h-4 text-[#168447]" />
                          ) : (
                            <Play className="w-3.5 h-3.5 text-[#34445b]" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </aside>
            )}

            {/* RIGHT / MAIN SIDE: Lesson Header, Video Player, Progress Bar, Tabs & Content */}
            <section className="min-w-0 flex flex-col gap-5">
              {enrollment.progressStatus === 'COMPLETED' && (
                <div className="glass p-4 border-emerald-300 bg-emerald-50/70 flex items-center gap-3">
                  <Award className="w-6 h-6 text-[#168447] shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-emerald-950">Course Completed!</p>
                    <p className="text-xs text-emerald-800">All active lessons have been completed.</p>
                  </div>
                </div>
              )}

              {selectedLesson ? (
                <>
                  <div className="glass p-5 sm:p-7">
                    <div className="text-[11px] font-bold tracking-[1.8px] text-[#245bd6] uppercase">
                      LESSON {lessons.findIndex((l) => l.id === selectedLesson.id) + 1} OF {lessons.length}
                    </div>
                    <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#182230] tracking-[-0.03em]">
                      {selectedLesson.title}
                    </h1>
                    <p className="text-xs text-[#64748b] mt-1">{course?.instructorName}</p>

                    {/* Clean Video Player (no dark outer border/frame) */}
                    {selectedLesson.videoUrl && (
                      <div className="mt-5 rounded-[18px] overflow-hidden">
                        <video
                          controls
                          playsInline
                          preload="metadata"
                          onTimeUpdate={handleVideoTimeUpdate}
                          onPause={(e) => {
                            if (e.currentTarget.duration) {
                              const pct = Math.floor(
                                (e.currentTarget.currentTime / e.currentTarget.duration) * 100
                              );
                              syncWatchProgress(Math.max(pct, liveWatchPercent));
                            }
                          }}
                          onEnded={handleVideoEnded}
                          src={resolveMediaUrl(selectedLesson.videoUrl)}
                          className="w-full rounded-[18px] aspect-video block"
                        />
                      </div>
                    )}

                    {/* Linear Video-Timeline Progress Bar (or Mark Complete for non-video lessons) */}
                    <div className="mt-5 pt-4 border-t border-[#dce2ea]">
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
                                <span className="font-semibold text-[#182230]">
                                  {pct >= 100 ? 'Video Watched — Lesson Completed' : 'Video Watch Progress'}
                                </span>
                                <span
                                  className={`font-bold tabular-nums ${
                                    pct >= 100 ? 'text-[#168447]' : 'text-[#245bd6]'
                                  }`}
                                >
                                  {pct}%
                                </span>
                              </div>
                              <div className="forma-progress">
                                <span
                                  style={{
                                    width: `${pct}%`,
                                    background: pct >= 100 ? '#168447' : undefined,
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })()
                      ) : (
                        <div className="flex items-center justify-end">
                          {isCompleted(selectedLesson.id) ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#168447]">
                              <CheckCircle2 className="w-4 h-4" />
                              Lesson Completed
                            </span>
                          ) : enrollment.progressStatus !== 'COMPLETED' ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={handleCompleteLesson}
                              className="forma-btn-primary !py-2 !px-4 text-xs"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>{busy ? 'Saving...' : 'Mark Lesson Complete'}</span>
                            </button>
                          ) : null}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Segmented Tabs */}
                  <div className="forma-tabs">
                    {[
                      { key: 'Overview', label: 'Overview' },
                      ...(selectedLesson.pdfUrl ? [{ key: 'PDF Notes', label: 'PDF Notes' }] : []),
                      ...(selectedLesson.assignmentTitle
                        ? [{ key: 'Assignment', label: currentSubmission ? 'Assignment ✓' : 'Assignment' }]
                        : []),
                      { key: 'Discussion', label: `Discussion (${comments.length})` },
                    ].map((tab) => (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setResourceTab(tab.key)}
                        className={`forma-tab ${resourceTab === tab.key ? 'active' : ''}`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* Resource Content */}
                  <div className="glass p-6 sm:p-7 min-h-[220px]">
                    {resourceTab === 'Overview' && (
                      <div>
                        <h2 className="text-lg font-bold text-[#182230] mb-3">About this lesson</h2>
                        <div className="max-w-[68ch] text-sm text-[#334155] leading-[1.75] whitespace-pre-wrap">
                          {selectedLesson.content}
                        </div>
                      </div>
                    )}

                    {resourceTab === 'PDF Notes' && selectedLesson.pdfUrl && (
                      <div>
                        <h2 className="text-lg font-bold text-[#182230] mb-4">Lecture PDF Material</h2>
                        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-[16px] bg-[#eef3fc] border border-white">
                          <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-[12px] bg-[#e6edfc] text-[#245bd6] grid place-items-center">
                              <FileText className="w-5 h-5" />
                            </div>
                            <div>
                              <p className="text-sm font-bold text-[#182230]">Attached Lesson PDF</p>
                              <p className="text-xs text-[#64748b]">{selectedLesson.title}</p>
                            </div>
                          </div>
                          <a
                            href={resolveMediaUrl(selectedLesson.pdfUrl)}
                            target="_blank"
                            rel="noreferrer"
                            className="forma-btn-primary !py-2 !px-4 text-xs"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Open PDF</span>
                          </a>
                        </div>
                      </div>
                    )}

                    {resourceTab === 'Assignment' && selectedLesson.assignmentTitle && (
                      <div className="flex flex-col gap-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <div className="w-10 h-10 rounded-[12px] bg-[#e6edfc] text-[#245bd6] grid place-items-center shrink-0">
                              <ClipboardList className="w-5 h-5" />
                            </div>
                            <div>
                              <h2 className="text-lg font-bold text-[#182230]">
                                {selectedLesson.assignmentTitle}
                              </h2>
                              {selectedLesson.assignmentDescription && (
                                <p className="mt-1 text-sm text-[#64748b] whitespace-pre-wrap">
                                  {selectedLesson.assignmentDescription}
                                </p>
                              )}
                            </div>
                          </div>
                          {currentSubmission && (
                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#dcf5e6] border border-[#9bd7b0] text-[#116b37] text-xs font-semibold shrink-0">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Submitted
                            </span>
                          )}
                        </div>

                        {assignmentFeedback && (
                          <div className="p-3 rounded-[12px] bg-[#dcf5e6] border border-[#9bd7b0] text-xs font-semibold text-[#116b37]">
                            {assignmentFeedback}
                          </div>
                        )}

                        {currentSubmission ? (
                          <div className="p-4 rounded-[16px] bg-white/80 border border-[#9bd7b0] flex flex-col gap-2.5">
                            <p className="text-xs font-semibold text-[#116b37]">
                              You submitted this assignment on{' '}
                              {new Date(currentSubmission.submittedAt).toLocaleString()} (visible only to your
                              instructor).
                            </p>
                            {currentSubmission.submissionText && (
                              <p className="text-sm text-[#182230] bg-[#f7f9fc] p-3 rounded-[12px] border border-[#dce2ea] whitespace-pre-wrap">
                                {currentSubmission.submissionText}
                              </p>
                            )}
                            {currentSubmission.hasFile && (
                              <div>
                                <button
                                  type="button"
                                  onClick={() => handleDownloadOwnSubmission(currentSubmission)}
                                  className="forma-btn !py-2 !px-3 text-xs"
                                >
                                  <Download className="w-3.5 h-3.5 text-[#245bd6]" />
                                  <span>Your Uploaded File: {currentSubmission.fileName}</span>
                                </button>
                              </div>
                            )}
                          </div>
                        ) : (
                          <form onSubmit={handleSubmitAssignment} className="flex flex-col gap-3">
                            <textarea
                              rows={4}
                              value={submissionText}
                              onChange={(e) => setSubmissionText(e.target.value)}
                              placeholder="Write your assignment answer or notes..."
                              className="w-full p-4 rounded-[14px] border border-[#cbd5e1] bg-[#f7f9fc] text-sm text-[#182230] focus:bg-white focus:border-[#245bd6] focus:outline-none"
                            />
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <label className="forma-btn !py-2 !px-3.5 text-xs cursor-pointer">
                                <Upload className="w-3.5 h-3.5" />
                                <span>
                                  {submissionFile ? submissionFile.name : 'Attach File (PDF, DOC, ZIP, Image)'}
                                </span>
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
                                className="forma-btn-primary !py-2 !px-4 text-xs"
                              >
                                <Send className="w-3.5 h-3.5" />
                                <span>{submittingAssignment ? 'Submitting...' : 'Submit Assignment'}</span>
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    )}

                    {resourceTab === 'Discussion' && (
                      <div>
                        <div className="flex items-center gap-2 mb-4">
                          <MessageSquare className="w-4 h-4 text-[#245bd6]" />
                          <h2 className="text-lg font-bold text-[#182230]">Course Discussion</h2>
                        </div>

                        <form onSubmit={handlePostComment} className="flex gap-2.5 mb-5">
                          <input
                            type="text"
                            required
                            maxLength={2000}
                            value={commentText}
                            onChange={(e) => setCommentText(e.target.value)}
                            placeholder="Ask a doubt or leave a comment..."
                            className="flex-1 h-10 px-3.5 rounded-[13px] border border-[#cbd5e1] bg-[#f7f9fc] text-sm text-[#182230] focus:bg-white focus:border-[#245bd6] focus:outline-none"
                          />
                          <button type="submit" disabled={postingComment} className="forma-btn-primary !py-2 !px-4 text-xs">
                            <Send className="w-3.5 h-3.5" />
                            <span>Post</span>
                          </button>
                        </form>

                        {comments.length === 0 ? (
                          <p className="text-xs text-[#64748b]">No comments yet. Start the discussion!</p>
                        ) : (
                          <div className="divide-y divide-[#dce2ea]">
                            {comments.map((c) => (
                              <div key={c.id} className="py-3.5">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="font-bold text-[#182230]">
                                    {c.actorName} ({c.actorRole})
                                  </span>
                                  <span className="text-[#64748b] tabular-nums">
                                    {new Date(c.createdAt).toLocaleString()}
                                  </span>
                                </div>
                                <p className="mt-1 text-sm text-[#334155]">{c.details}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="glass p-8 text-center text-sm text-[#64748b]">
                  This course has no lessons yet.
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
