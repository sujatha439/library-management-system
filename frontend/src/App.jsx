import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';

import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import SetupAdminPage from './pages/SetupAdminPage';

import AdminDashboard from './pages/AdminDashboard';
import LibrarianDashboard from './pages/LibrarianDashboard';
import StudentDashboard from './pages/StudentDashboard';

import BooksPage from './pages/BooksPage';
import CategoriesPage from './pages/CategoriesPage';
import UsersPage from './pages/UsersPage';
import TransactionsPage from './pages/TransactionsPage';
import MyBorrowsPage from './pages/MyBorrowsPage';
import ReservationsPage from './pages/ReservationsPage';
import FinesPage from './pages/FinesPage';
import ReportsPage from './pages/ReportsPage';
import ActivityLogsPage from './pages/ActivityLogsPage';
import NotificationsPage from './pages/NotificationsPage';
import ProfilePage from './pages/ProfilePage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            {/* Public / Role-Specific Auth Routes */}
            <Route path="/login" element={<LoginPage defaultPortal="all" />} />
            <Route path="/admin/login" element={<LoginPage defaultPortal="admin" />} />
            <Route
              path="/librarian/login"
              element={<LoginPage defaultPortal="librarian" />}
            />
            <Route
              path="/student/login"
              element={<LoginPage defaultPortal="student" />}
            />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/setup-admin" element={<SetupAdminPage />} />

            {/* Admin Portal */}
            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route path="/admin" element={<DashboardLayout />}>
                <Route index element={<AdminDashboard />} />
                <Route path="books" element={<BooksPage />} />
                <Route path="categories" element={<CategoriesPage />} />
                <Route path="users" element={<UsersPage />} />
                <Route path="transactions" element={<TransactionsPage />} />
                <Route path="reservations" element={<ReservationsPage />} />
                <Route path="fines" element={<FinesPage />} />
                <Route path="reports" element={<ReportsPage />} />
                <Route path="activity-logs" element={<ActivityLogsPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>
            </Route>

            {/* Librarian Portal */}
            <Route element={<ProtectedRoute allowedRoles={['librarian']} />}>
              <Route path="/librarian" element={<DashboardLayout />}>
                <Route index element={<LibrarianDashboard />} />
                <Route path="books" element={<BooksPage />} />
                <Route path="transactions" element={<TransactionsPage />} />
                <Route path="reservations" element={<ReservationsPage />} />
                <Route path="fines" element={<FinesPage />} />
                <Route path="reports" element={<ReportsPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>
            </Route>

            {/* Student Portal */}
            <Route element={<ProtectedRoute allowedRoles={['student']} />}>
              <Route path="/student" element={<DashboardLayout />}>
                <Route index element={<StudentDashboard />} />
                <Route path="books" element={<BooksPage />} />
                <Route path="borrows" element={<MyBorrowsPage />} />
                <Route path="reservations" element={<ReservationsPage />} />
                <Route path="fines" element={<FinesPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>
            </Route>

            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
