import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute from './components/ProtectedRoute';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import NotFoundPage from './pages/NotFoundPage';

import InstructorDashboardPage from './pages/instructor/InstructorDashboardPage';
import CourseManagementPage from './pages/instructor/CourseManagementPage';
import CourseFormPage from './pages/instructor/CourseFormPage';
import InstructorCourseDetailPage from './pages/instructor/InstructorCourseDetailPage';
import EnrollmentsProvisioningPage from './pages/instructor/EnrollmentsProvisioningPage';
import InactivityAlertsPage from './pages/instructor/InactivityAlertsPage';
import ActivityHistoryPage from './pages/instructor/ActivityHistoryPage';

import CourseCataloguePage from './pages/learner/CourseCataloguePage';
import MyLearningPage from './pages/learner/MyLearningPage';
import CourseLearningPlayerPage from './pages/learner/CourseLearningPlayerPage';

import AccountSettingsPage from './pages/AccountSettingsPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminProfileRequestsPage from './pages/admin/AdminProfileRequestsPage';
import AdminCoursesPage from './pages/admin/AdminCoursesPage';
import AdminAuditLogsPage from './pages/admin/AdminAuditLogsPage';

function App() {
  useEffect(() => {
    const onPointerMove = (e) => {
      const card = e.target.closest?.('.liquid');
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--x', `${e.clientX - rect.left}px`);
      card.style.setProperty('--y', `${e.clientY - rect.top}px`);
    };
    document.addEventListener('pointermove', onPointerMove);
    return () => document.removeEventListener('pointermove', onPointerMove);
  }, []);

  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Instructor Routes */}
          <Route
            path="/instructor/dashboard"
            element={
              <ProtectedRoute allowedRoles={['INSTRUCTOR']}>
                <InstructorDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/instructor/courses"
            element={
              <ProtectedRoute allowedRoles={['INSTRUCTOR']}>
                <CourseManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/instructor/courses/new"
            element={
              <ProtectedRoute allowedRoles={['INSTRUCTOR']}>
                <CourseFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/instructor/courses/:courseId/edit"
            element={
              <ProtectedRoute allowedRoles={['INSTRUCTOR']}>
                <CourseFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/instructor/courses/:courseId"
            element={
              <ProtectedRoute allowedRoles={['INSTRUCTOR']}>
                <InstructorCourseDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/instructor/enrollments"
            element={
              <ProtectedRoute allowedRoles={['INSTRUCTOR']}>
                <EnrollmentsProvisioningPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/instructor/alerts"
            element={
              <ProtectedRoute allowedRoles={['INSTRUCTOR']}>
                <InactivityAlertsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/instructor/activity"
            element={
              <ProtectedRoute allowedRoles={['INSTRUCTOR']}>
                <ActivityHistoryPage />
              </ProtectedRoute>
            }
          />

          {/* Learner Routes */}
          <Route
            path="/learner/catalogue"
            element={
              <ProtectedRoute allowedRoles={['LEARNER']}>
                <CourseCataloguePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/learner/my-learning"
            element={
              <ProtectedRoute allowedRoles={['LEARNER']}>
                <MyLearningPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/learner/learn/:courseId"
            element={
              <ProtectedRoute allowedRoles={['LEARNER']}>
                <CourseLearningPlayerPage />
              </ProtectedRoute>
            }
          />

          {/* Admin Routes */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminUsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/requests"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminProfileRequestsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/courses"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminCoursesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/audit"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminAuditLogsPage />
              </ProtectedRoute>
            }
          />

          {/* Shared Account Settings */}
          <Route
            path="/settings"
            element={
              <ProtectedRoute allowedRoles={['ADMIN', 'INSTRUCTOR', 'LEARNER']}>
                <AccountSettingsPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
