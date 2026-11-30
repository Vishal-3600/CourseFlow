import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Edit,
  Plus,
  ArrowUp,
  ArrowDown,
  Trash2,
  Send,
  Archive,
  RotateCcw,
  Download,
  UserPlus,
  History,
  AlertCircle,
  Video,
  FileText,
  ClipboardList,
  X,
  Upload,
} from 'lucide-react';
import AppLayout from '../../components/AppLayout';
import StatusBadge from '../../components/StatusBadge';
import ConfirmDialog from '../../components/ConfirmDialog';
import LearnerPulseSection from '../../components/LearnerPulseSection';
import api, { resolveMediaUrl } from '../../api/client';

export default function InstructorCourseDetailPage() {
  const { courseId } = useParams();
  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Lesson modal/form state
  const [showLessonForm, setShowLessonForm] = useState(false);
  const [editingLesson, setEditingLesson] = useState(null);
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonContent, setLessonContent] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');
  const [assignmentTitle, setAssignmentTitle] = useState('');
  const [assignmentDescription, setAssignmentDescription] = useState('');
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [savingLesson, setSavingLesson] = useState(false);

  // Submissions modal state (instructor-only view)
  const [submissionsModalLesson, setSubmissionsModalLesson] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);

  const [confirmState, setConfirmState] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [cRes, lRes, eRes] = await Promise.all([
        api.get(`/courses/${courseId}`),
        api.get(`/courses/${courseId}/lessons`),
        api.get(`/courses/${courseId}/enrollments`),
      ]);
      setCourse(cRes.data);
      setLessons(lRes.data);
      setEnrollments(eRes.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load course details.');
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openNewLesson = () => {
    setEditingLesson(null);
    setLessonTitle('');
    setLessonContent('');
    setVideoUrl('');
    setPdfUrl('');
    setAssignmentTitle('');
    setAssignmentDescription('');
    setShowLessonForm(true);
  };

  const openEditLesson = (lesson) => {
    setEditingLesson(lesson);
    setLessonTitle(lesson.title);
    setLessonContent(lesson.content);
    setVideoUrl(lesson.videoUrl || '');
    setPdfUrl(lesson.pdfUrl || '');
    setAssignmentTitle(lesson.assignmentTitle || '');
    setAssignmentDescription(lesson.assignmentDescription || '');
    setShowLessonForm(true);
  };

  const handleUploadFile = async (file, category, onDone, setUploading) => {
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post(`/files/upload?category=${category}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      onDone(res.data.url);
    } catch (err) {
      setError(err.response?.data?.message || `Failed to upload ${category}.`);
    } finally {
      setUploading(false);
    }
  };

  const handleSaveLesson = async (e) => {
    e.preventDefault();
    setSavingLesson(true);
    setError('');
    setFeedback('');
    try {
      const payload = {
        title: lessonTitle,
        content: lessonContent,
        videoUrl: videoUrl || null,
        pdfUrl: pdfUrl || null,
        assignmentTitle: assignmentTitle || null,
        assignmentDescription: assignmentDescription || null,
      };
      if (editingLesson) {
        await api.put(`/lessons/${editingLesson.id}`, payload);
        setFeedback('Lesson updated.');
      } else {
        await api.post(`/courses/${courseId}/lessons`, payload);
        setFeedback('Lesson added.');
      }
      setShowLessonForm(false);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save lesson.');
    } finally {
      setSavingLesson(false);
    }
  };

  const openSubmissionsModal = async (lesson) => {
    setSubmissionsModalLesson(lesson);
    setSubmissions([]);
    setLoadingSubmissions(true);
    try {
      const res = await api.get(`/lessons/${lesson.id}/submissions`);
      setSubmissions(res.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load student submissions.');
    } finally {
      setLoadingSubmissions(false);
    }
  };

  const handleDownloadSubmissionFile = async (submission) => {
    try {
      const res = await api.get(`/submissions/${submission.id}/file`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', submission.fileName || `submission-${submission.id}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to download submission file.');
    }
  };

  const handleMove = async (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= lessons.length) return;
    const reordered = [...lessons];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);
    const lessonIds = reordered.map((l) => l.id);

    setError('');
    try {
      await api.put(`/courses/${courseId}/lessons/reorder`, { lessonIds });
      setLessons(reordered);
      setFeedback('Lessons reordered.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reorder lessons.');
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmState) return;
    setActionLoading(true);
    setError('');
    setFeedback('');
    try {
      if (confirmState.type === 'delete-lesson') {
        await api.delete(`/lessons/${confirmState.lessonId}`);
        setFeedback('Lesson removed.');
      } else {
        await api.post(`/courses/${courseId}/${confirmState.action}`);
        setFeedback(`Course ${confirmState.action}ed.`);
      }
      setConfirmState(null);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Action failed.');
      setConfirmState(null);
    } finally {
      setActionLoading(false);
    }
  };

  const handleExportCsv = async () => {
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
    <AppLayout breadcrumb={course?.title || 'Course Detail'}>
      <Link to="/instructor/courses" className="forma-btn !py-2 !px-3.5 text-xs mb-4">
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Courses</span>
      </Link>

      {error && (
        <div className="mb-4 p-3.5 rounded-[14px] bg-rose-50 border border-rose-200 flex items-start gap-2 text-sm text-rose-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
      {feedback && (
        <div className="mb-4 p-3.5 rounded-[14px] bg-[#dcf5e6] border border-[#9bd7b0] text-sm text-[#116b37]">
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="p-8 glass text-sm text-[#64748b]">
          Loading course...
        </div>
      ) : course ? (
        <div className="flex flex-col gap-6">
          {/* Course Header Card */}
          <div className="glass overflow-hidden">
            {course.coverImageUrl && (
              <img
                src={resolveMediaUrl(course.coverImageUrl)}
                alt={course.title}
                className="w-full h-48 object-cover border-b border-slate-100"
              />
            )}
            <div className="p-6 flex flex-col lg:flex-row lg:items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <StatusBadge status={course.status} />
                  <span className="text-xs font-medium text-[#4d556b]">{course.category}</span>
                </div>
                <h1 className="mt-2 text-2xl font-bold text-[#0b1c30]">{course.title}</h1>
                <p className="mt-2 text-sm text-[#434655] max-w-3xl leading-relaxed">{course.description}</p>
                <div className="mt-4 flex items-center gap-4 text-xs text-[#4d556b] tabular-nums">
                  <span><strong className="text-[#0b1c30]">{lessons.length}</strong> lessons</span>
                  <span><strong className="text-[#0b1c30]">{course.enrollmentCount}</strong> enrolled learners</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Link
                  to={`/instructor/courses/${courseId}/edit`}
                  className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0b1c30] inline-flex items-center gap-1.5"
                >
                  <Edit className="w-3.5 h-3.5" />
                  <span>Edit Details</span>
                </Link>

                {course.status === 'DRAFT' && (
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmState({
                        type: 'lifecycle',
                        action: 'publish',
                        title: 'Publish Course',
                        message: 'Publishing makes this course visible to learners for enrollment.',
                      })
                    }
                    className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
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
                        type: 'lifecycle',
                        action: 'archive',
                        title: 'Archive Course',
                        message: 'Archived courses cannot accept new enrollments, but existing learners keep access.',
                      })
                    }
                    className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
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
                        type: 'lifecycle',
                        action: 'restore',
                        title: 'Restore Course',
                        message: 'Restore this course to Published status?',
                      })
                    }
                    className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-[#004ac6] inline-flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restore</span>
                  </button>
                )}

                <Link
                  to={`/instructor/enrollments?courseId=${courseId}`}
                  className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0b1c30] inline-flex items-center gap-1.5"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Enrollments</span>
                </Link>

                <Link
                  to={`/instructor/activity?courseId=${courseId}`}
                  className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0b1c30] inline-flex items-center gap-1.5"
                >
                  <History className="w-3.5 h-3.5" />
                  <span>Activity</span>
                </Link>

                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0b1c30] inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>
          </div>

          {/* Learner Progress at a Glance */}
          <LearnerPulseSection
            title="Learner Progress in This Course"
            subtitle="See who has finished, who is partway through, and who has gone quiet (14+ days inactive)."
            learners={enrollments}
          />

          {/* Lesson Management Section */}
          <div className="glass p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold text-[#0b1c30]">Course Curriculum</h2>
                <p className="text-xs text-[#434655]">
                  Add lessons with text, video, PDF materials, and assignments.
                </p>
              </div>
              <button
                type="button"
                onClick={openNewLesson}
                className="h-9 px-3.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Lesson</span>
              </button>
            </div>

            {showLessonForm && (
              <form
                onSubmit={handleSaveLesson}
                className="mb-6 p-5 rounded-xl bg-[#eff4ff] border border-[#dbe1ff] flex flex-col gap-4"
              >
                <h3 className="text-sm font-semibold text-[#0b1c30]">
                  {editingLesson ? `Edit Lesson: ${editingLesson.title}` : 'New Lesson'}
                </h3>

                <input
                  type="text"
                  required
                  maxLength={200}
                  value={lessonTitle}
                  onChange={(e) => setLessonTitle(e.target.value)}
                  placeholder="Lesson title"
                  className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm text-[#0b1c30] focus:border-[#2563eb] focus:outline-none"
                />

                <textarea
                  required
                  rows={4}
                  value={lessonContent}
                  onChange={(e) => setLessonContent(e.target.value)}
                  placeholder="Lesson reading content..."
                  className="p-3 rounded-lg border border-slate-300 bg-white text-sm text-[#0b1c30] focus:border-[#2563eb] focus:outline-none"
                />

                {/* Video & PDF Upload Row */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-lg bg-white border border-slate-200">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-[#0b1c30] inline-flex items-center gap-1.5">
                        <Video className="w-3.5 h-3.5 text-[#004ac6]" />
                        Lesson Video (optional)
                      </span>
                      {videoUrl && (
                        <button
                          type="button"
                          onClick={() => setVideoUrl('')}
                          className="text-[11px] text-rose-600 hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    {videoUrl ? (
                      <video controls src={resolveMediaUrl(videoUrl)} className="w-full h-32 rounded-[12px]" />
                    ) : (
                      <label className="flex items-center justify-center h-20 rounded-lg border border-dashed border-slate-300 hover:border-[#2563eb] cursor-pointer text-xs text-[#434655] gap-1.5">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingVideo ? 'Uploading video...' : 'Upload Video (MP4, WEBM, MOV)'}</span>
                        <input
                          type="file"
                          accept="video/mp4,video/webm,video/quicktime"
                          disabled={uploadingVideo}
                          onChange={(e) => handleUploadFile(e.target.files?.[0], 'videos', setVideoUrl, setUploadingVideo)}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>

                  <div className="p-3.5 rounded-lg bg-white border border-slate-200">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-[#0b1c30] inline-flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-[#004ac6]" />
                        Lesson PDF (optional)
                      </span>
                      {pdfUrl && (
                        <button
                          type="button"
                          onClick={() => setPdfUrl('')}
                          className="text-[11px] text-rose-600 hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    {pdfUrl ? (
                      <div className="flex items-center justify-between p-2.5 rounded bg-slate-50 border border-slate-200">
                        <span className="text-xs text-[#0b1c30] truncate">PDF attached</span>
                        <a
                          href={resolveMediaUrl(pdfUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-semibold text-[#004ac6] hover:underline"
                        >
                          Preview PDF
                        </a>
                      </div>
                    ) : (
                      <label className="flex items-center justify-center h-20 rounded-lg border border-dashed border-slate-300 hover:border-[#2563eb] cursor-pointer text-xs text-[#434655] gap-1.5">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingPdf ? 'Uploading PDF...' : 'Upload PDF Document'}</span>
                        <input
                          type="file"
                          accept="application/pdf"
                          disabled={uploadingPdf}
                          onChange={(e) => handleUploadFile(e.target.files?.[0], 'pdfs', setPdfUrl, setUploadingPdf)}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                </div>

                {/* Assignment Section */}
                <div className="p-3.5 rounded-lg bg-white border border-slate-200 flex flex-col gap-2.5">
                  <span className="text-xs font-semibold text-[#0b1c30] inline-flex items-center gap-1.5">
                    <ClipboardList className="w-3.5 h-3.5 text-[#004ac6]" />
                    Lesson Assignment (optional)
                  </span>
                  <input
                    type="text"
                    maxLength={200}
                    value={assignmentTitle}
                    onChange={(e) => setAssignmentTitle(e.target.value)}
                    placeholder="Assignment title (leave blank if no assignment)"
                    className="h-9 px-3 rounded-lg border border-slate-300 text-sm text-[#0b1c30] focus:border-[#2563eb] focus:outline-none"
                  />
                  {assignmentTitle.trim() && (
                    <textarea
                      rows={3}
                      value={assignmentDescription}
                      onChange={(e) => setAssignmentDescription(e.target.value)}
                      placeholder="Assignment instructions for students..."
                      className="p-3 rounded-lg border border-slate-300 text-sm text-[#0b1c30] focus:border-[#2563eb] focus:outline-none"
                    />
                  )}
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowLessonForm(false)}
                    className="h-8 px-3 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingLesson || uploadingVideo || uploadingPdf}
                    className="h-8 px-3.5 rounded-md bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold disabled:opacity-60"
                  >
                    {savingLesson ? 'Saving...' : editingLesson ? 'Update Lesson' : 'Add Lesson'}
                  </button>
                </div>
              </form>
            )}

            {lessons.length === 0 ? (
              <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl">
                <p className="text-sm text-[#434655]">No lessons yet. Add your first lesson to enable publishing.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {lessons.map((lesson, idx) => (
                  <div
                    key={lesson.id}
                    className="p-4 bg-white hover:bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="w-7 h-7 rounded-full bg-[#eff4ff] text-[#004ac6] text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[#0b1c30] truncate">{lesson.title}</h3>
                        <p className="text-xs text-[#434655] line-clamp-1 mt-0.5">{lesson.content}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          {lesson.videoUrl && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[11px] font-medium">
                              <Video className="w-3 h-3" /> Video
                            </span>
                          )}
                          {lesson.pdfUrl && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-purple-50 text-purple-700 text-[11px] font-medium">
                              <FileText className="w-3 h-3" /> PDF
                            </span>
                          )}
                          {lesson.assignmentTitle && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-700 text-[11px] font-medium">
                              <ClipboardList className="w-3 h-3" /> Assignment: {lesson.assignmentTitle}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {lesson.assignmentTitle && (
                        <button
                          type="button"
                          onClick={() => openSubmissionsModal(lesson)}
                          className="h-8 px-2.5 mr-1 rounded-md border border-slate-200 bg-white hover:bg-[#eff4ff] text-xs font-semibold text-[#004ac6] inline-flex items-center gap-1"
                        >
                          <ClipboardList className="w-3.5 h-3.5" />
                          <span>Submissions</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMove(idx, -1)}
                        title="Move Up"
                        className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === lessons.length - 1}
                        onClick={() => handleMove(idx, 1)}
                        title="Move Down"
                        className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditLesson(lesson)}
                        title="Edit Lesson"
                        className="p-1.5 rounded-md text-slate-600 hover:bg-slate-100"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({
                            type: 'delete-lesson',
                            lessonId: lesson.id,
                            title: 'Remove Lesson',
                            message: `Remove "${lesson.title}" from active curriculum? Existing learner completions are preserved safely.`,
                            tone: 'danger',
                          })
                        }
                        title="Remove Lesson"
                        className="p-1.5 rounded-md text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* Instructor-Only Student Submissions Modal */}
      {submissionsModalLesson && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-2xl bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#0b1c30]">
                  Student Submissions — {submissionsModalLesson.assignmentTitle}
                </h3>
                <p className="text-xs text-[#434655]">Lesson: {submissionsModalLesson.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setSubmissionsModalLesson(null)}
                className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              {loadingSubmissions ? (
                <p className="text-sm text-[#434655] text-center py-6">Loading submissions...</p>
              ) : submissions.length === 0 ? (
                <p className="text-sm text-[#434655] text-center py-6">
                  No students have submitted this assignment yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {submissions.map((s) => (
                    <div key={s.id} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-[#0b1c30]">{s.learnerName}</p>
                          <p className="text-xs text-[#434655]">{s.learnerEmail}</p>
                        </div>
                        <span className="text-xs text-[#737686] tabular-nums">
                          Submitted {new Date(s.submittedAt).toLocaleString()}
                        </span>
                      </div>
                      {s.submissionText && (
                        <p className="mt-2 p-3 rounded-lg bg-slate-50 border border-slate-200 text-sm text-[#334155] whitespace-pre-wrap">
                          {s.submissionText}
                        </p>
                      )}
                      {s.hasFile && (
                        <button
                          type="button"
                          onClick={() => handleDownloadSubmissionFile(s)}
                          className="mt-2 h-8 px-3 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#004ac6] inline-flex items-center gap-1.5"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download: {s.fileName}</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirmState}
        title={confirmState?.title || ''}
        message={confirmState?.message || ''}
        confirmTone={confirmState?.tone || 'primary'}
        confirmLabel="Confirm"
        loading={actionLoading}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmState(null)}
      />
    </AppLayout>
  );
}
