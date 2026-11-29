import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  UserPlus,
  AlertTriangle,
  History,
  Compass,
  GraduationCap,
  LogOut,
  Menu,
  X,
  Plus,
  Shield,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';

export default function AppLayout({
  children,
  title,
  breadcrumb,
  sidebarCollapsed: controlledCollapsed,
  onToggleSidebar,
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [internalCollapsed, setInternalCollapsed] = useState(false);
  const [alertCount, setAlertCount] = useState(0);

  const isCollapsed = controlledCollapsed !== undefined ? controlledCollapsed : internalCollapsed;
  const toggleCollapse = () => {
    if (onToggleSidebar) {
      onToggleSidebar(!isCollapsed);
    } else {
      setInternalCollapsed((prev) => !prev);
    }
  };

  const isInstructor = user?.role === 'INSTRUCTOR';

  useEffect(() => {
    if (isInstructor) {
      api.get('/alerts/inactive-learners')
        .then((res) => setAlertCount(res.data?.activeCount ?? 0))
        .catch(() => {});
    }
  }, [isInstructor]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const instructorNav = [
    { to: '/instructor/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/instructor/courses', label: 'Courses', icon: BookOpen },
    { to: '/instructor/enrollments', label: 'Enrollments', icon: UserPlus },
    { to: '/instructor/alerts', label: 'Inactivity Alerts', icon: AlertTriangle, badge: alertCount },
    { to: '/instructor/activity', label: 'Activity History', icon: History },
    { to: '/instructor/instructors', label: 'Instructors', icon: Shield },
  ];

  const learnerNav = [
    { to: '/learner/catalogue', label: 'Course Catalogue', icon: Compass },
    { to: '/learner/my-learning', label: 'My Learning', icon: GraduationCap },
  ];

  const navItems = isInstructor ? instructorNav : learnerNav;

  const SidebarContent = ({ collapsed = false }) => (
    <div className="flex flex-col justify-between h-full">
      <div>
        <div className={`h-16 flex items-center border-b border-slate-100 ${collapsed ? 'justify-center px-2' : 'justify-between px-4'}`}>
          <Link
            to={isInstructor ? '/instructor/dashboard' : '/learner/catalogue'}
            className="flex items-center gap-2.5 overflow-hidden"
            title="CourseFlow"
          >
            <div className="w-8 h-8 rounded-lg bg-[#2563eb] flex items-center justify-center text-white shadow-sm shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            {!collapsed && (
              <span className="text-base font-bold text-[#0b1c30] tracking-tight whitespace-nowrap">
                CourseFlow
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-md text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>

          {!collapsed && (
            <button
              type="button"
              onClick={toggleCollapse}
              title="Collapse sidebar"
              className="hidden lg:inline-flex p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="hidden lg:flex justify-center pt-2">
            <button
              type="button"
              onClick={toggleCollapse}
              title="Expand sidebar"
              className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {!collapsed && (
          <div className="px-3 pt-3 pb-1">
            <div className="bg-[#eff4ff] rounded-lg px-3 py-2 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#2563eb]" />
              <span className="text-xs font-semibold text-[#004ac6] uppercase tracking-wider">
                {isInstructor ? 'Instructor Workspace' : 'Learner Portal'}
              </span>
            </div>
          </div>
        )}

        <nav className={`flex flex-col gap-1 mt-3 ${collapsed ? 'px-2 items-center' : 'px-3'}`}>
          {navItems.map(({ to, label, icon: Icon, badge }) => (
            <NavLink
              key={to}
              to={to}
              title={label}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center rounded-lg text-sm font-medium transition-colors relative ${
                  collapsed ? 'justify-center w-10 h-10' : 'justify-between px-3 py-2.5 w-full'
                } ${
                  isActive
                    ? 'bg-[#2563eb] text-white shadow-sm'
                    : 'text-[#434655] hover:bg-[#e5eeff] hover:text-[#0b1c30]'
                }`
              }
            >
              <div className={`flex items-center ${collapsed ? '' : 'gap-3'}`}>
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span>{label}</span>}
              </div>
              {badge > 0 && !collapsed && (
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#ba1a1a] text-white text-[11px] font-semibold tabular-nums">
                  {badge}
                </span>
              )}
              {badge > 0 && collapsed && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#ba1a1a] text-white text-[9px] font-bold flex items-center justify-center">
                  {badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className={`p-3 border-t border-slate-100 flex flex-col gap-2 ${collapsed ? 'items-center' : ''}`}>
        {!collapsed ? (
          <div className="flex items-center gap-3 px-2 py-2 rounded-lg bg-[#eff4ff]">
            <div className="w-8 h-8 rounded-full bg-[#004ac6] text-white flex items-center justify-center text-xs font-bold shrink-0">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#0b1c30] truncate">{user?.name}</p>
              <p className="text-[11px] text-[#434655] truncate">{user?.email}</p>
            </div>
          </div>
        ) : (
          <div
            title={`${user?.name} (${user?.email})`}
            className="w-8 h-8 rounded-full bg-[#004ac6] text-white flex items-center justify-center text-xs font-bold"
          >
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
        )}
        <button
          type="button"
          onClick={handleLogout}
          title="Sign Out"
          className={`flex items-center rounded-lg text-sm font-medium text-[#434655] hover:bg-rose-50 hover:text-rose-600 transition-colors ${
            collapsed ? 'justify-center w-10 h-10' : 'gap-2 px-3 py-2 w-full'
          }`}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f8f9ff] flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block fixed left-0 top-0 h-screen bg-white border-r border-slate-200/80 z-40 transition-all duration-200 ${
          isCollapsed ? 'w-16' : 'w-64'
        }`}
      >
        <SidebarContent collapsed={isCollapsed} />
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-64 max-w-[80vw] bg-white h-full z-10 shadow-xl">
            <SidebarContent collapsed={false} />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${isCollapsed ? 'lg:pl-16' : 'lg:pl-64'}`}>
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-md text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-[#434655] hidden sm:inline">CourseFlow</span>
              {breadcrumb && (
                <>
                  <span className="text-slate-300 hidden sm:inline">/</span>
                  <span className="font-semibold text-[#0b1c30] truncate">{breadcrumb}</span>
                </>
              )}
              {!breadcrumb && title && (
                <span className="font-semibold text-[#0b1c30] truncate">{title}</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isInstructor && (
              <Link
                to="/instructor/courses/new"
                className="h-9 px-3.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-semibold inline-flex items-center gap-1.5 shadow-sm transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">New Course</span>
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
