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
} from 'lucide-react';
import AppLayout from '../../components/AppLayout';
import StatusBadge from '../../components/StatusBadge';
import ConfirmDialog from '../../components/ConfirmDialog';
import api from '../../api/client';

export default function InstructorCourseDetailPage() {
  const { courseId } = useParams();
  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Lesson modal/form state
  const [showLessonForm, setShowLessonForm] = useState(false);
  const [editingLesson, setEditingLesson] = useState(null);
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonContent, setLessonContent] = useState('');
  const [savingLesson, setSavingLesson] = useState(false);

  const [confirmState, setConfirmState] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [cRes, lRes] = await Promise.all([
        api.get(`/courses/${courseId}`),
        api.get(`/courses/${courseId}/lessons`),
      ]);
      setCourse(cRes.data);
      setLessons(lRes.data);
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
    setShowLessonForm(true);
  };

  const openEditLesson = (lesson) => {
    setEditingLesson(lesson);
    setLessonTitle(lesson.title);
    setLessonContent(lesson.content);
    setShowLessonForm(true);
  };

  const handleSaveLesson = async (e) => {
    e.preventDefault();
    setSavingLesson(true);
    setError('');
    setFeedback('');
    try {
      if (editingLesson) {
        await api.put(`/lessons/${editingLesson.id}`, { title: lessonTitle, content: lessonContent });
        setFeedback('Lesson updated.');
      } else {
        await api.post(`/courses/${courseId}/lessons`, { title: lessonTitle, content: lessonContent });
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
      <Link
        to="/instructor/courses"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#434655] hover:text-[#0b1c30] mb-4"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Courses</span>
      </Link>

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

      {loading ? (
        <div className="p-8 bg-white rounded-xl border border-slate-200 text-sm text-[#434655]">
          Loading course...
        </div>
      ) : course ? (
        <div className="flex flex-col gap-6">
          {/* Course Header Card */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-6">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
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

          {/* Lesson Management Section */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold text-[#0b1c30]">Course Curriculum</h2>
                <p className="text-xs text-[#434655]">Add, edit, reorder, or soft-remove lessons.</p>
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
                className="mb-6 p-4 rounded-xl bg-[#eff4ff] border border-[#dbe1ff] flex flex-col gap-3"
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
                  rows={5}
                  value={lessonContent}
                  onChange={(e) => setLessonContent(e.target.value)}
                  placeholder="Lesson content..."
                  className="p-3 rounded-lg border border-slate-300 bg-white text-sm text-[#0b1c30] focus:border-[#2563eb] focus:outline-none"
                />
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
                    disabled={savingLesson}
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
                    className="p-4 bg-white hover:bg-slate-50/70 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="w-7 h-7 rounded-full bg-[#eff4ff] text-[#004ac6] text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[#0b1c30] truncate">{lesson.title}</h3>
                        <p className="text-xs text-[#434655] line-clamp-1 mt-0.5">{lesson.content}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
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
