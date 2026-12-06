import { useState, useEffect, useCallback } from 'react';
import { FileBarChart2, Download, Printer } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';

export default function ReportsPage() {
  const toast = useToast();
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    status: 'all',
  });

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.startDate) params.append('startDate', filters.startDate);
      if (filters.endDate) params.append('endDate', filters.endDate);
      if (filters.status !== 'all') params.append('status', filters.status);

      const { data } = await api.get(`/reports/borrowing?${params.toString()}`);
      setRecords(data.data || []);
      setSummary(data.summary || null);
    } catch {
      toast.error('Failed to generate borrowing report');
    } finally {
      setLoading(false);
    }
  }, [filters, toast]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const exportCSV = () => {
    if (records.length === 0) {
      toast.warning('No rows to export');
      return;
    }
    const headers = [
      'Book Title',
      'ISBN',
      'Student Name',
      'Member ID',
      'Issue Date',
      'Due Date',
      'Return Date',
      'Status',
      'Fine (INR)',
    ];
    const rows = records.map((r) => [
      `"${(r.book?.title || '').replace(/"/g, '""')}"`,
      r.book?.isbn || '',
      `"${(r.student?.name || '').replace(/"/g, '""')}"`,
      r.student?.memberId || '',
      new Date(r.issueDate).toISOString().split('T')[0],
      new Date(r.dueDate).toISOString().split('T')[0],
      r.returnDate ? new Date(r.returnDate).toISOString().split('T')[0] : '',
      r.status,
      r.fineAmount || 0,
    ]);
    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `library-borrowing-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Report exported as CSV');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Borrowing Reports</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Filter circulation history by date range and export CSV or print-ready statements.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button onClick={() => window.print()} className="btn-secondary">
            <Printer className="w-4 h-4" />
            Print
          </button>
          <button onClick={exportCSV} className="btn-primary">
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="card p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="label-text">Start Date</label>
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
            className="input-field"
          />
        </div>
        <div>
          <label className="label-text">End Date</label>
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
            className="input-field"
          />
        </div>
        <div>
          <label className="label-text">Status</label>
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="input-field"
          >
            <option value="all">All Statuses</option>
            <option value="issued">Issued</option>
            <option value="overdue">Overdue</option>
            <option value="returned">Returned</option>
          </select>
        </div>
      </div>

      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard title="Transactions" value={summary.totalTransactions} icon={FileBarChart2} accent="navy" />
          <StatCard title="Currently Issued" value={summary.issuedCount} accent="indigo" />
          <StatCard title="Returned" value={summary.returnedCount} accent="emerald" />
          <StatCard title="Overdue" value={summary.overdueCount} accent="rose" />
          <StatCard title="Fines Generated" value={`₹${summary.totalFineGenerated}`} accent="amber" />
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Generating borrowing report..." />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-5">Book</th>
                  <th className="py-3 px-5">Student</th>
                  <th className="py-3 px-5">Issue Date</th>
                  <th className="py-3 px-5">Due Date</th>
                  <th className="py-3 px-5">Return Date</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5 text-right">Fine</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {records.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5">
                      <p className="font-semibold text-slate-900">{r.book?.title}</p>
                      <p className="text-xs font-mono text-slate-500">{r.book?.isbn}</p>
                    </td>
                    <td className="py-3 px-5">
                      <p className="font-medium text-slate-800">{r.student?.name}</p>
                      <p className="text-xs text-slate-500">{r.student?.memberId}</p>
                    </td>
                    <td className="py-3 px-5 text-xs text-slate-600">
                      {new Date(r.issueDate).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-3 px-5 text-xs text-slate-600">
                      {new Date(r.dueDate).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-3 px-5 text-xs text-slate-600">
                      {r.returnDate ? new Date(r.returnDate).toLocaleDateString('en-IN') : '—'}
                    </td>
                    <td className="py-3 px-5">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="py-3 px-5 text-right text-xs font-semibold tabular-nums">
                      ₹{r.fineAmount || 0}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
