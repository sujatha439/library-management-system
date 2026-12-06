import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  BookCheck,
  ArrowRightLeft,
  AlertTriangle,
  CalendarClock,
  IndianRupee,
  RefreshCw,
} from 'lucide-react';
import api from '../services/api';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import { useToast } from '../context/ToastContext';

export default function LibrarianDashboard() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await api.get('/reports/librarian-dashboard');
      setData(res.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load librarian dashboard');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadDashboard();
    const handler = () => loadDashboard();
    window.addEventListener('slms:refresh', handler);
    return () => window.removeEventListener('slms:refresh', handler);
  }, [loadDashboard]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      await api.post('/borrow/sync-overdue');
      await loadDashboard();
      toast.success('Overdue status & due reminders updated');
    } catch {
      toast.error('Sync failed');
    } finally {
      setSyncing(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading circulation desk..." />;
  if (!data) return null;

  const { stats, recentTransactions, dueSoonOrOverdue } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Librarian Circulation Desk</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Monitor active loans, overdue returns, reservations, and fine collections.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button onClick={handleSync} disabled={syncing} className="btn-secondary">
            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
            Check Overdue
          </button>
          <Link to="/librarian/transactions" className="btn-primary">
            <ArrowRightLeft className="w-4 h-4" />
            Issue / Return Books
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          title="Available Copies"
          value={stats.availableBooks}
          subtitle={`of ${stats.totalBooks} total copies`}
          icon={BookCheck}
          accent="emerald"
        />
        <StatCard
          title="Currently Issued"
          value={stats.issuedBooks}
          icon={ArrowRightLeft}
          accent="indigo"
        />
        <StatCard
          title="Overdue Books"
          value={stats.overdueBooks}
          icon={AlertTriangle}
          accent="rose"
        />
        <StatCard
          title="Reservations"
          value={stats.activeReservations}
          icon={CalendarClock}
          accent="sky"
        />
        <StatCard
          title="Pending Fines"
          value={`₹${stats.pendingFinesAmount}`}
          icon={IndianRupee}
          accent="amber"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Overdue & Due Soon */}
        <div className="card overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Due Soon & Overdue</h3>
              <p className="text-xs text-slate-500">Loans past due or due within 48 hours</p>
            </div>
            <Link
              to="/librarian/transactions"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Manage all
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {dueSoonOrOverdue.length === 0 ? (
              <p className="p-6 text-sm text-slate-500 text-center">
                No overdue or urgent return deadlines right now.
              </p>
            ) : (
              dueSoonOrOverdue.map((r) => (
                <div key={r._id} className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{r.book?.title}</p>
                    <p className="text-xs text-slate-500">
                      {r.student?.name} ({r.student?.memberId})
                    </p>
                  </div>
                  <div className="text-right">
                    <StatusBadge status={r.status} />
                    <p className="text-xs text-slate-500 mt-1">
                      Due:{' '}
                      {new Date(r.dueDate).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                      })}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="card overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Recent Transactions</h3>
              <p className="text-xs text-slate-500">Latest issues & returns</p>
            </div>
          </div>
          <div className="divide-y divide-slate-100">
            {recentTransactions.map((r) => (
              <div key={r._id} className="p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{r.book?.title}</p>
                  <p className="text-xs text-slate-500">
                    {r.student?.name} • Shelf {r.book?.shelfNumber}
                  </p>
                </div>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
