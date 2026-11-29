import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Save, AlertCircle, Image as ImageIcon, Upload, X } from 'lucide-react';
import AppLayout from '../../components/AppLayout';
import api, { resolveMediaUrl } from '../../api/client';

const CATEGORIES = ['Engineering', 'Security', 'Leadership', 'Product', 'Operations', 'General'];

export default function CourseFormPage() {
  const { courseId } = useParams();
  const isEdit = Boolean(courseId);
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Engineering');
  const [description, setDescription] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [uploadingCover, setUploadingCover] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEdit) return;
    api.get(`/courses/${courseId}`)
      .then((res) => {
        setTitle(res.data.title);
        setCategory(res.data.category);
        setDescription(res.data.description);
        setCoverImageUrl(res.data.coverImageUrl || '');
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load course.'))
      .finally(() => setLoading(false));
  }, [courseId, isEdit]);

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/files/upload?category=covers', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setCoverImageUrl(res.data.url);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload cover photo.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = { title, category, description, coverImageUrl: coverImageUrl || null };
      const res = isEdit
        ? await api.put(`/courses/${courseId}`, payload)
        : await api.post('/courses', payload);
      navigate(`/instructor/courses/${res.data.id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save course.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout breadcrumb={isEdit ? 'Edit Course' : 'Create Course'}>
      <div className="max-w-2xl mx-auto">
        <Link
          to={isEdit ? `/instructor/courses/${courseId}` : '/instructor/courses'}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#434655] hover:text-[#0b1c30] mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </Link>

        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-6 sm:p-8">
          <h1 className="text-xl font-bold text-[#0b1c30]">
            {isEdit ? 'Edit Course Details' : 'Create New Course'}
          </h1>
          <p className="text-sm text-[#434655] mt-1">
            {isEdit
              ? 'Update title, category, cover photo, or description. Changes are recorded in the immutable activity log.'
              : 'New courses start in DRAFT status. Add at least one lesson before publishing.'}
          </p>

          {error && (
            <div className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-2 text-sm text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <p className="py-8 text-sm text-[#434655]">Loading course...</p>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-5">
              {/* Cover Photo Upload */}
              <div>
                <label className="block text-xs font-semibold text-[#0b1c30] mb-1.5">
                  Course Cover Photo (optional)
                </label>
                {coverImageUrl ? (
                  <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                    <img
                      src={resolveMediaUrl(coverImageUrl)}
                      alt="Course cover"
                      className="w-full h-48 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setCoverImageUrl('')}
                      className="absolute top-2.5 right-2.5 h-8 px-2.5 rounded-lg bg-slate-900/75 hover:bg-slate-900 text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center h-36 rounded-xl border-2 border-dashed border-slate-300 hover:border-[#2563eb] bg-[#f8f9ff] cursor-pointer transition-colors">
                    <ImageIcon className="w-7 h-7 text-[#737686] mb-1.5" />
                    <span className="text-xs font-semibold text-[#0b1c30] inline-flex items-center gap-1.5">
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingCover ? 'Uploading cover photo...' : 'Upload cover photo (JPG, PNG, WEBP)'}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleCoverUpload}
                      disabled={uploadingCover}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0b1c30] mb-1.5" htmlFor="title">
                  Course Title
                </label>
                <input
                  id="title"
                  type="text"
                  required
                  maxLength={200}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Enterprise Cloud Security Fundamentals"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-[#0b1c30] focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0b1c30] mb-1.5" htmlFor="category">
                  Category
                </label>
                <select
                  id="category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-[#0b1c30] bg-white focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0b1c30] mb-1.5" htmlFor="description">
                  Description
                </label>
                <textarea
                  id="description"
                  required
                  rows={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe learning objectives, target audience, and key outcomes..."
                  className="w-full p-3 rounded-lg border border-slate-300 text-sm text-[#0b1c30] focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <Link
                  to={isEdit ? `/instructor/courses/${courseId}` : '/instructor/courses'}
                  className="h-9 px-4 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 inline-flex items-center"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={submitting || uploadingCover}
                  className="h-9 px-4 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-semibold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  <span>{submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Draft Course'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
