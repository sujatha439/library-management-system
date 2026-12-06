import { useState, useEffect, useCallback } from 'react';
import {
  BookOpen,
  BookCheck,
  ArrowRightLeft,
  Users,
  UserCog,
  AlertTriangle,
  IndianRupee,
  CalendarClock,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  Legend,
} from 'recharts';
import api from '../services/api';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import { useToast } from '../context/ToastContext';

export default function AdminDashboard() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await api.get('/reports/admin-dashboard');
      setData(res.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load dashboard analytics');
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
      toast.success('Overdue checks and reminders synced');
    } catch {
      toast.error('Failed to sync overdue records');
    } finally {
      setSyncing(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading library analytics..." />;
  if (!data) return null;

  const { stats, monthlyBorrowStats, mostBorrowedBooks, recentlyIssuedBooks } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Analytics Overview</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time metrics across catalog inventory, circulation, users, and fines.
          </p>
        </div>
        <button
          onClick={handleSync}
          disabled={syncing}
          className="btn-secondary self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
          Sync Overdue & Reminders
        </button>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Books (Copies)"
          value={stats.totalBooks}
          subtitle={`${stats.totalBookTitles} unique catalog titles`}
          icon={BookOpen}
          accent="navy"
        />
        <StatCard
          title="Available Books"
          value={stats.availableBooks}
          subtitle="Ready on shelves for issue"
          icon={BookCheck}
          accent="emerald"
        />
        <StatCard
          title="Issued Books"
          value={stats.issuedBooks}
          subtitle={`${stats.activeReservations} active reservation(s)`}
          icon={ArrowRightLeft}
          accent="indigo"
        />
        <StatCard
          title="Overdue Books"
          value={stats.overdueBooks}
          subtitle="Accruing ₹5/day late fee"
          icon={AlertTriangle}
          accent="rose"
        />
        <StatCard
          title="Total Students"
          value={stats.totalStudents}
          subtitle="Registered student borrowers"
          icon={Users}
          accent="sky"
        />
        <StatCard
          title="Total Librarians"
          value={stats.totalLibrarians}
          subtitle="Circulation desk staff"
          icon={UserCog}
          accent="indigo"
        />
        <StatCard
          title="Pending Fines"
          value={`₹${stats.pendingFinesAmount}`}
          subtitle={`${stats.pendingFinesCount} unpaid fine record(s)`}
          icon={IndianRupee}
          accent="amber"
        />
        <StatCard
          title="Reservation Queue"
          value={stats.activeReservations}
          subtitle="Waiting / notified holds"
          icon={CalendarClock}
          accent="sky"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5 sm:p-6">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900">
              Monthly Borrowing Statistics
            </h3>
            <p className="text-xs text-slate-500">
              Books issued vs returned over the last 6 months
            </p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyBorrowStats}>
                <defs>
                  <linearGradient id="colorIssued" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorReturned" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="issued"
                  name="Issued"
                  stroke="#4f46e5"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorIssued)"
                />
                <Area
                  type="monotone"
                  dataKey="returned"
                  name="Returned"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorReturned)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5 sm:p-6">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900">Most Borrowed Books</h3>
            <p className="text-xs text-slate-500">
              Top circulating titles by cumulative borrow count
            </p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={mostBorrowedBooks.map((b) => ({
                  name: b.title.length > 20 ? `${b.title.slice(0, 20)}...` : b.title,
                  borrows: b.borrowCount,
                }))}
                layout="vertical"
                margin={{ left: 10, right: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={135}
                  tick={{ fontSize: 11, fill: '#334155' }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="borrows" name="Total Borrows" fill="#1e3567" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recently Issued Books Table */}
      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Recently Issued Books</h3>
            <p className="text-xs text-slate-500">Latest circulation activity</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-5">Book</th>
                <th className="py-3 px-5">Student</th>
                <th className="py-3 px-5">Issued On</th>
                <th className="py-3 px-5">Due Date</th>
                <th className="py-3 px-5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {recentlyIssuedBooks.map((item) => (
                <tr key={item._id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-5">
                    <p className="font-semibold text-slate-900">{item.book?.title}</p>
                    <p className="text-xs text-slate-500 font-mono">{item.book?.isbn}</p>
                  </td>
                  <td className="py-3.5 px-5">
                    <p className="font-medium text-slate-800">{item.student?.name}</p>
                    <p className="text-xs text-slate-500">{item.student?.memberId}</p>
                  </td>
                  <td className="py-3.5 px-5 text-slate-600 text-xs">
                    {new Date(item.issueDate).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </td>
                  <td className="py-3.5 px-5 text-slate-600 text-xs">
                    {new Date(item.dueDate).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </td>
                  <td className="py-3.5 px-5">
                    <StatusBadge status={item.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
