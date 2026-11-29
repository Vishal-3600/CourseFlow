import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, BookOpen, Users, ChevronLeft, ChevronRight, ArrowRight, CheckCircle2 } from 'lucide-react';
import AppLayout from '../../components/AppLayout';
import api, { resolveMediaUrl } from '../../api/client';

const COVER_THEMES = [
  'bg-[#dce7fb] text-[#234a94]',
  'bg-[#dceee5] text-[#226648]',
  'bg-[#e7e1f5] text-[#5c438b]',
];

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
        <div className="text-[11px] font-bold tracking-[1.8px] text-[#245bd6] uppercase mb-1.5">
          EXPLORE CURRICULUM
        </div>
        <h1 className="text-3xl font-extrabold text-[#182230] tracking-[-0.04em]">Course Catalogue</h1>
        <p className="text-sm text-[#64748b] mt-1">
          Discover published courses and enroll to start learning.
        </p>
      </div>

      {error && (
        <div className="mb-4 p-3.5 rounded-[14px] bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Search & Filters */}
      <div className="glass !rounded-[18px] p-4 mb-6 flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="forma-search flex-1">
          <Search className="w-4 h-4 text-[#64748b] shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            placeholder="Search published courses..."
            className="w-full bg-transparent text-sm text-[#182230] placeholder:text-[#64748b] outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(0);
            }}
            className="h-10 px-3.5 rounded-[13px] bg-[#f7f9fc] border border-[#c7d0de] text-sm text-[#182230] outline-none cursor-pointer"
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
            className="h-10 px-3.5 rounded-[13px] bg-[#f7f9fc] border border-[#c7d0de] text-sm text-[#182230] outline-none cursor-pointer"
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
            <div key={i} className="h-64 glass animate-pulse" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="glass p-12 text-center">
          <BookOpen className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <p className="text-sm text-[#64748b]">No published courses match your search.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {courses.map((course, idx) => {
            const enrollment = enrolledMap[course.id];
            const theme = COVER_THEMES[idx % COVER_THEMES.length];

            return (
              <article key={course.id} className="glass liquid p-3 flex flex-col justify-between">
                <div>
                  {course.coverImageUrl ? (
                    <img
                      src={resolveMediaUrl(course.coverImageUrl)}
                      alt={course.title}
                      className="w-full h-40 object-cover rounded-[16px]"
                    />
                  ) : (
                    <div className={`h-40 rounded-[16px] p-5 relative overflow-hidden ${theme}`}>
                      <span className="text-[10px] tracking-[2px] font-bold uppercase opacity-80">
                        {course.category}
                      </span>
                      <div className="text-xl font-extrabold tracking-[-0.03em] mt-2 line-clamp-2 max-w-[85%]">
                        {course.title}
                      </div>
                      <div className="absolute right-4 bottom-0 text-[72px] font-extrabold opacity-15 tracking-[-4px] leading-none select-none">
                        {course.title?.slice(0, 2).toUpperCase()}
                      </div>
                    </div>
                  )}

                  <div className="px-2 pt-4">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[11px] font-semibold text-[#245bd6] uppercase tracking-wider">
                        {course.category}
                      </span>
                      {enrollment && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#168447]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Enrolled
                        </span>
                      )}
                    </div>
                    <h2 className="text-base font-bold text-[#182230]">{course.title}</h2>
                    <p className="mt-1.5 text-xs text-[#64748b] line-clamp-3 leading-relaxed">
                      {course.description}
                    </p>
                  </div>
                </div>

                <div className="px-2 pb-2 pt-4 mt-4 border-t border-[#dce2ea]">
                  <div className="flex items-center justify-between text-xs text-[#64748b] mb-3">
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
                    <Link to={`/learner/learn/${course.id}`} className="forma-btn w-full">
                      <span>Continue Learning</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      disabled={enrollingId === course.id}
                      onClick={() => handleEnroll(course.id)}
                      className="forma-btn-primary w-full"
                    >
                      <span>{enrollingId === course.id ? 'Enrolling...' : 'Enroll Now'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between text-xs text-[#64748b]">
          <span className="tabular-nums">
            Page {page + 1} of {totalPages} ({totalElements} courses)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="forma-btn !py-1.5 !px-3 text-xs"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              disabled={page + 1 >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="forma-btn !py-1.5 !px-3 text-xs"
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
