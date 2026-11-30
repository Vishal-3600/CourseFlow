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
  Sun,
  Moon,
  Settings,
  Users,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import api from '../api/client';

export default function AppLayout({
  children,
  title,
  breadcrumb,
  sidebarCollapsed: controlledCollapsed,
  onToggleSidebar,
}) {
  const { user, logout } = useAuth();
  const { dark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [internalCollapsed, setInternalCollapsed] = useState(false);
  const [alertCount, setAlertCount] = useState(0);
  const [pendingRequestCount, setPendingRequestCount] = useState(0);

  const isCollapsed = controlledCollapsed !== undefined ? controlledCollapsed : internalCollapsed;
  const toggleCollapse = () => {
    if (onToggleSidebar) {
      onToggleSidebar(!isCollapsed);
    } else {
      setInternalCollapsed((prev) => !prev);
    }
  };

  const isAdmin = user?.role === 'ADMIN';
  const isInstructor = user?.role === 'INSTRUCTOR';

  useEffect(() => {
    if (isInstructor) {
      api.get('/alerts/inactive-learners')
        .then((res) => setAlertCount(res.data?.activeCount ?? 0))
        .catch(() => {});
    }
    if (isAdmin) {
      api.get('/admin/profile-change-requests/pending-count')
        .then((res) => setPendingRequestCount(res.data?.pendingCount ?? 0))
        .catch(() => {});
    }
  }, [isInstructor, isAdmin]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const adminNav = [
    { to: '/admin/dashboard', label: 'Analytics', icon: LayoutDashboard },
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/requests', label: 'Profile Requests', icon: UserCheck, badge: pendingRequestCount },
    { to: '/admin/courses', label: 'All Courses', icon: BookOpen },
    { to: '/admin/audit', label: 'Audit Logs', icon: History },
    { to: '/settings', label: 'Account Settings', icon: Settings },
  ];

  const instructorNav = [
    { to: '/instructor/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/instructor/courses', label: 'Courses', icon: BookOpen },
    { to: '/instructor/enrollments', label: 'Enrollments', icon: UserPlus },
    { to: '/instructor/alerts', label: 'Inactivity Alerts', icon: AlertTriangle, badge: alertCount },
    { to: '/instructor/activity', label: 'Activity History', icon: History },
    { to: '/settings', label: 'Account Settings', icon: Settings },
  ];

  const learnerNav = [
    { to: '/learner/my-learning', label: 'My Learning', icon: GraduationCap },
    { to: '/learner/catalogue', label: 'Course Catalogue', icon: Compass },
    { to: '/settings', label: 'Account Settings', icon: Settings },
  ];

  const navItems = isAdmin ? adminNav : isInstructor ? instructorNav : learnerNav;
  const homePath = isAdmin ? '/admin/dashboard' : isInstructor ? '/instructor/dashboard' : '/learner/my-learning';
  const workspaceSubtitle = isAdmin ? 'Admin Console' : isInstructor ? 'Instructor Studio' : 'Learning platform';
  const workspaceLabel = isAdmin ? 'Admin Control' : isInstructor ? 'Instructor Ops' : 'Workspace';

  const SidebarContent = ({ collapsed = false }) => (
    <div className="flex flex-col justify-between h-full">
      <div>
        <div className={`flex items-center pb-5 ${collapsed ? 'justify-center px-1' : 'justify-between px-2.5'}`}>
          <Link
            to={homePath}
            className="flex items-center gap-3 overflow-hidden"
            title="CourseFlow"
          >
            <div className="w-10 h-10 rounded-[14px] bg-[#245bd6] flex items-center justify-center text-white shadow-[0_6px_15px_#245bd633] shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            {!collapsed && (
              <div className="leading-tight">
                <div className="text-[20px] font-extrabold text-[#182230] tracking-[-0.06em]">
                  courseflow.
                </div>
                <div className="text-[11px] text-[#64748b]">
                  {workspaceSubtitle}
                </div>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-xl text-slate-500 hover:bg-slate-200/60"
          >
            <X className="w-5 h-5" />
          </button>

          {!collapsed && (
            <button
              type="button"
              onClick={toggleCollapse}
              title="Collapse sidebar"
              className="hidden lg:inline-flex p-1.5 rounded-xl text-slate-400 hover:text-[#245bd6] hover:bg-[#e9eef6] transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="hidden lg:flex justify-center pb-2">
            <button
              type="button"
              onClick={toggleCollapse}
              title="Expand sidebar"
              className="p-1.5 rounded-xl text-slate-400 hover:text-[#245bd6] hover:bg-[#e9eef6] transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {!collapsed && (
          <div className="text-[10px] font-bold tracking-[1.5px] text-[#7d899b] px-3 py-2 uppercase">
            {workspaceLabel}
          </div>
        )}

        <nav className={`flex flex-col gap-1 mt-1 ${collapsed ? 'items-center' : ''}`}>
          {navItems.map(({ to, label, icon: Icon, badge }) => (
            <NavLink
              key={to}
              to={to}
              title={label}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center rounded-[12px] text-sm transition-all relative border ${
                  collapsed ? 'justify-center w-11 h-11' : 'justify-between px-3 py-3 w-full'
                } ${
                  isActive
                    ? 'bg-[#e2eaff] border-[#c6d6fb] text-[#1749bd] font-semibold shadow-[inset_0_1px_2px_#ffffff]'
                    : 'border-transparent text-[#526176] font-medium hover:bg-[#e9eef6]'
                }`
              }
            >
              <div className={`flex items-center ${collapsed ? '' : 'gap-3'}`}>
                <Icon className="w-[18px] h-[18px] shrink-0" />
                {!collapsed && <span>{label}</span>}
              </div>
              {badge > 0 && !collapsed && (
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-rose-600 text-white text-[11px] font-semibold tabular-nums">
                  {badge}
                </span>
              )}
              {badge > 0 && collapsed && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[9px] font-bold flex items-center justify-center">
                  {badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className={`pt-4 border-t border-[#dce2ea] flex flex-col gap-2 ${collapsed ? 'items-center' : ''}`}>
        {!collapsed ? (
          <div className="flex items-center gap-2.5 px-2 py-1.5">
            <div className="w-9 h-9 rounded-full bg-[#dce7ff] text-[#245bd6] flex items-center justify-center text-sm font-bold shrink-0">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-[#182230] truncate">{user?.name}</p>
              <p className="text-[11px] text-[#64748b] truncate">{user?.email}</p>
            </div>
          </div>
        ) : (
          <div
            title={`${user?.name} (${user?.email})`}
            className="w-9 h-9 rounded-full bg-[#dce7ff] text-[#245bd6] flex items-center justify-center text-sm font-bold"
          >
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
        )}
        <button
          type="button"
          onClick={handleLogout}
          title="Sign Out"
          className={`flex items-center rounded-[12px] text-sm font-medium text-[#526176] hover:bg-rose-50 hover:text-rose-600 transition-colors ${
            collapsed ? 'justify-center w-11 h-11' : 'gap-2.5 px-3 py-2.5 w-full'
          }`}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#edf0f5] p-3 sm:p-4 flex gap-5">
      {/* Desktop Floating Glass Sidebar */}
      <aside
        className={`hidden lg:block sticky top-4 h-[calc(100vh-32px)] glass px-3.5 py-5 shrink-0 z-30 transition-all duration-200 ${
          isCollapsed ? 'w-[76px]' : 'w-[250px]'
        }`}
      >
        <SidebarContent collapsed={isCollapsed} />
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/30 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <aside className="relative m-3 w-64 max-w-[80vw] glass px-3.5 py-5 h-[calc(100dvh-24px)] z-10 bg-[#f8faff]/95">
            <SidebarContent collapsed={false} />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-4 z-20 glass !rounded-[18px] px-4 sm:px-5 py-3 mb-7 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden w-10 h-10 rounded-[13px] border border-[#d0d8e4] bg-[#f7f9fc] flex items-center justify-center text-[#34445b]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-[13px] text-[#64748b] truncate">
              <span className="hidden sm:inline">{isInstructor ? 'Instructor' : 'Workspace'}</span>
              {(breadcrumb || title) && (
                <>
                  <span className="hidden sm:inline">/</span>
                  <span className="font-semibold text-[#182230] truncate">{breadcrumb || title}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              title={dark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle dark mode"
              className="w-9 h-9 rounded-[12px] border border-[#d0d8e4] dark:border-slate-700 bg-[#f7f9fc] dark:bg-slate-800 text-[#34445b] dark:text-slate-200 flex items-center justify-center hover:bg-[#e5edfc] dark:hover:bg-slate-700 transition-colors"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            {isInstructor && (
              <Link to="/instructor/courses/new" className="forma-btn-primary !py-2 !px-3.5 text-xs">
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">New Course</span>
              </Link>
            )}
            <div
              title={user?.name}
              className="w-9 h-9 rounded-full bg-[#dce7ff] border border-[#bfd1f8] text-[#245bd6] flex items-center justify-center text-xs font-bold"
            >
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
          </div>
        </header>

        <main className="flex-1 min-w-0 pb-8">
          {children}
        </main>
      </div>
    </div>
  );
}
