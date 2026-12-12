import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  Users,
  Tags,
  ArrowRightLeft,
  CalendarClock,
  IndianRupee,
  FileBarChart2,
  Activity,
  Bell,
  QrCode,
  LogOut,
  Menu,
  X,
  UserCircle,
  Library,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import NotificationCenter from '../components/NotificationCenter';
import QRScannerModal from '../components/QRScannerModal';
import AppFooter from '../components/AppFooter';

const NAV_BY_ROLE = {
  admin: [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/books', label: 'Books Catalog', icon: BookOpen },
    { to: '/admin/categories', label: 'Categories', icon: Tags },
    { to: '/admin/users', label: 'Users & Staff', icon: Users },
    { to: '/admin/transactions', label: 'Issue & Return', icon: ArrowRightLeft },
    { to: '/admin/reservations', label: 'Reservations', icon: CalendarClock },
    { to: '/admin/fines', label: 'Fines & Dues', icon: IndianRupee },
    { to: '/admin/reports', label: 'Reports', icon: FileBarChart2 },
    { to: '/admin/activity-logs', label: 'Activity Logs', icon: Activity },
    { to: '/admin/notifications', label: 'Notifications', icon: Bell },
  ],
  librarian: [
    { to: '/librarian', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/librarian/books', label: 'Books Catalog', icon: BookOpen },
    { to: '/librarian/transactions', label: 'Issue & Return', icon: ArrowRightLeft },
    { to: '/librarian/reservations', label: 'Reservations', icon: CalendarClock },
    { to: '/librarian/fines', label: 'Fines & Payments', icon: IndianRupee },
    { to: '/librarian/reports', label: 'Borrowing Reports', icon: FileBarChart2 },
    { to: '/librarian/notifications', label: 'Notifications', icon: Bell },
  ],
  student: [
    { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/student/books', label: 'Browse Library', icon: BookOpen },
    { to: '/student/borrows', label: 'My Borrowed Books', icon: ArrowRightLeft },
    { to: '/student/reservations', label: 'Reservations', icon: CalendarClock },
    { to: '/student/fines', label: 'Fines & Receipts', icon: IndianRupee },
    { to: '/student/notifications', label: 'Notifications', icon: Bell },
    { to: '/student/profile', label: 'My Profile', icon: UserCircle },
  ],
};

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);

  const navItems = NAV_BY_ROLE[user?.role] || NAV_BY_ROLE.student;
  const isStaff = user?.role === 'admin' || user?.role === 'librarian';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-navy-950/50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 bg-navy-900 text-slate-200 flex flex-col transition-transform duration-200 ease-in-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex items-center justify-between px-5 h-16 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shadow-md shadow-indigo-950/40">
              <Library className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-base font-bold text-white tracking-tight block leading-none">
                LibraFlow
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-indigo-300">
                {user?.role} Portal
              </span>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-slate-400 hover:text-white"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 shrink-0">
          <div className="p-3 rounded-xl bg-white/5 mb-2">
            <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
            <p className="text-xs text-slate-400 truncate">{user?.email}</p>
            <span className="inline-block mt-1.5 px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-200 text-[10px] font-mono">
              {user?.memberId}
            </span>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                Smart Library Management System
              </p>
              <p className="text-xs text-slate-500">
                Welcome back, <span className="font-semibold text-slate-800">{user?.name}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {isStaff && (
              <button
                onClick={() => setQrOpen(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 shadow-sm transition-colors"
              >
                <QrCode className="w-4 h-4 text-indigo-300" />
                <span>QR Scan</span>
              </button>
            )}
            <NotificationCenter />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
        <AppFooter />
      </div>

      {isStaff && (
        <QRScannerModal
          isOpen={qrOpen}
          onClose={() => setQrOpen(false)}
          onActionComplete={() => {
            window.dispatchEvent(new CustomEvent('slms:refresh'));
          }}
        />
      )}
    </div>
  );
}
