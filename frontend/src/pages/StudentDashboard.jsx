import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  AlertTriangle,
  IndianRupee,
  CalendarClock,
  Clock,
  ArrowRight,
} from 'lucide-react';
import api from '../services/api';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import BookCover from '../components/BookCover';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { useToast } from '../context/ToastContext';

export default function StudentDashboard() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await api.get('/reports/student-dashboard');
      setData(res.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load student dashboard');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) return <LoadingSpinner label="Loading your library summary..." />;
  if (!data) return null;

  const { stats, activeBorrows, reservations, recentHistory } = data;

  const getDaysDiff = (dueDate) => {
    const diff = new Date(dueDate).getTime() - Date.now();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Student Library Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track your active loans, return deadlines, reservations, and fines.
          </p>
        </div>
        <Link to="/student/books" className="btn-primary self-start sm:self-auto">
          <BookOpen className="w-4 h-4" />
          Browse Catalog
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Currently Borrowed"
          value={`${stats.currentlyBorrowedCount} / ${stats.maxBorrowLimit}`}
          subtitle="Maximum 3 active books"
          icon={BookOpen}
          accent="indigo"
        />
        <StatCard
          title="Overdue Books"
          value={stats.overdueCount}
          subtitle={stats.overdueCount > 0 ? 'Please return immediately' : 'All deadlines on track'}
          icon={AlertTriangle}
          accent={stats.overdueCount > 0 ? 'rose' : 'emerald'}
        />
        <StatCard
          title="Total Pending Fines"
          value={`₹${stats.totalPendingFine}`}
          subtitle="Rate: ₹5 per day late"
          icon={IndianRupee}
          accent={stats.totalPendingFine > 0 ? 'amber' : 'emerald'}
        />
        <StatCard
          title="Active Reservations"
          value={stats.activeReservationCount}
          subtitle={`${stats.totalBorrowedAllTime} total books borrowed`}
          icon={CalendarClock}
          accent="sky"
        />
      </div>

      {/* Currently Borrowed & Return Deadlines */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Currently Borrowed & Upcoming Deadlines
            </h3>
            <p className="text-xs text-slate-500">14-day standard borrowing period</p>
          </div>
          <Link
            to="/student/borrows"
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
          >
            Full history <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {activeBorrows.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No books currently borrowed"
            description="Browse the library catalog to discover books and check shelf availability."
            action={
              <Link to="/student/books" className="btn-primary text-xs">
                Browse Library
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeBorrows.map((b) => {
              const daysLeft = getDaysDiff(b.dueDate);
              return (
                <div
                  key={b._id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex gap-3.5"
                >
                  <BookCover
                    src={b.book?.coverImage}
                    title={b.book?.title}
                    className="w-16 h-24"
                  />
                  <div className="flex-1 min-w-0">
                    <StatusBadge status={b.status} />
                    <h4 className="font-bold text-slate-900 text-sm mt-1.5 line-clamp-2">
                      {b.book?.title}
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {b.book?.author}
                    </p>
                    <div className="mt-2.5 flex items-center gap-1.5 text-xs font-medium">
                      <Clock
                        className={`w-3.5 h-3.5 ${
                          daysLeft < 0
                            ? 'text-rose-600'
                            : daysLeft <= 2
                            ? 'text-amber-600'
                            : 'text-indigo-600'
                        }`}
                      />
                      <span
                        className={
                          daysLeft < 0
                            ? 'text-rose-700 font-semibold'
                            : daysLeft <= 2
                            ? 'text-amber-700 font-semibold'
                            : 'text-slate-600'
                        }
                      >
                        {daysLeft < 0
                          ? `Overdue by ${Math.abs(daysLeft)} day(s) • ₹${b.fineAmount}`
                          : daysLeft === 0
                          ? 'Due today'
                          : `Due in ${daysLeft} day(s)`}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Reservation Status */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-900">Reservation Status</h3>
            <Link
              to="/student/reservations"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Manage
            </Link>
          </div>
          {reservations.length === 0 ? (
            <p className="text-sm text-slate-500">
              You have no active book reservations.
            </p>
          ) : (
            <div className="space-y-3">
              {reservations.map((r) => (
                <div
                  key={r._id}
                  className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {r.book?.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      Shelf {r.book?.shelfNumber} •{' '}
                      {r.status === 'notified'
                        ? 'Ready for pickup!'
                        : 'In waiting queue'}
                    </p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recently Borrowed */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-900">Recently Borrowed</h3>
            <Link
              to="/student/borrows"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View all
            </Link>
          </div>
          {recentHistory.length === 0 ? (
            <p className="text-sm text-slate-500">No borrowing history yet.</p>
          ) : (
            <div className="space-y-3">
              {recentHistory.slice(0, 4).map((h) => (
                <div
                  key={h._id}
                  className="p-3 rounded-xl border border-slate-100 bg-slate-50/70 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      {h.book?.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      Issued{' '}
                      {new Date(h.issueDate).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                  <StatusBadge status={h.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
