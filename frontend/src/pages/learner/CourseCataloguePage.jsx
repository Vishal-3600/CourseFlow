import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, BookOpen, Users, ChevronLeft, ChevronRight, ArrowRight, CheckCircle2 } from 'lucide-react';
import AppLayout from '../../components/AppLayout';
import api, { resolveMediaUrl } from '../../api/client';

export default function CourseCataloguePage() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [enrolledMap, setEnrolledMap] = useState({});
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortDir, setSortDir] = useState('desc');

  const [loading, setLoading] = useState(true);
  const [enrollingId, setEnrollingId] = useState(null);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, size: 9, sortBy, sortDir };
      if (search.trim()) params.search = search.trim();
      if (category) params.category = category;

      const [cRes, eRes] = await Promise.all([
        api.get('/courses', { params }),
        api.get('/my/enrollments'),
      ]);

      setCourses(cRes.data.content || []);
      setTotalPages(cRes.data.totalPages ?? 0);
      setTotalElements(cRes.data.totalElements ?? 0);

      const map = {};
      (eRes.data || []).forEach((e) => {
        map[e.courseId] = e;
      });
      setEnrolledMap(map);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load course catalogue.');
    } finally {
      setLoading(false);
    }
  }, [page, search, category, sortBy, sortDir]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleEnroll = async (courseId) => {
    setEnrollingId(courseId);
    setError('');
    try {
      await api.post(`/courses/${courseId}/enroll`);
      navigate(`/learner/learn/${courseId}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not enroll in course.');
    } finally {
      setEnrollingId(null);
    }
  };

  return (
    <AppLayout breadcrumb="Course Catalogue">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#0b1c30] tracking-tight">Course Catalogue</h1>
        <p className="text-sm text-[#434655] mt-1">
          Explore published enterprise training courses and enroll to start learning.
        </p>
      </div>

      {error && (
        <div className="mb-4 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-sm mb-6 flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#737686] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            placeholder="Search published courses..."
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
            value={`${sortBy}:${sortDir}`}
            onChange={(e) => {
              const [sb, sd] = e.target.value.split(':');
              setSortBy(sb);
              setSortDir(sd);
              setPage(0);
            }}
            className="h-9 px-3 rounded-lg bg-[#eff4ff] text-sm text-[#0b1c30] outline-none cursor-pointer"
          >
            <option value="createdAt:desc">Newest</option>
            <option value="title:asc">Title (A–Z)</option>
            <option value="enrollmentCount:desc">Most Popular</option>
          </select>
        </div>
      </div>

      {/* Course Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-56 bg-white rounded-xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm text-[#434655]">No published courses match your search.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {courses.map((course) => {
            const enrollment = enrolledMap[course.id];
            return (
              <div
                key={course.id}
                className="bg-white rounded-xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {course.coverImageUrl && (
                    <img
                      src={resolveMediaUrl(course.coverImageUrl)}
                      alt={course.title}
                      className="w-full h-40 object-cover border-b border-slate-100"
                    />
                  )}
                  <div className="p-5 pb-0">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#eff4ff] text-[#004ac6] text-[11px] font-semibold">
                        {course.category}
                      </span>
                      {enrollment && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Enrolled
                        </span>
                      )}
                    </div>
                    <h2 className="text-base font-bold text-[#0b1c30]">{course.title}</h2>
                    <p className="mt-1.5 text-xs text-[#434655] line-clamp-3 leading-relaxed">
                      {course.description}
                    </p>
                  </div>
                </div>

                <div className="p-5 pt-4 mt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs text-[#4d556b] mb-3">
                    <span>By {course.instructorName}</span>
                    <span className="flex items-center gap-3 tabular-nums">
                      <span>{course.lessonCount} lessons</span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        {course.enrollmentCount}
                      </span>
                    </span>
                  </div>

                  {enrollment ? (
                    <Link
                      to={`/learner/learn/${course.id}`}
                      className="w-full h-9 rounded-lg bg-[#eff4ff] hover:bg-[#dbe1ff] text-[#004ac6] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>Continue Learning</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      disabled={enrollingId === course.id}
                      onClick={() => handleEnroll(course.id)}
                      className="w-full h-9 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
                    >
                      <span>{enrollingId === course.id ? 'Enrolling...' : 'Enroll Now'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between text-xs text-[#434655]">
          <span className="tabular-nums">
            Page {page + 1} of {totalPages} ({totalElements} courses)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              disabled={page + 1 >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
