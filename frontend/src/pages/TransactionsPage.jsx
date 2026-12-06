import { useState, useEffect, useCallback } from 'react';
import {
  ArrowRightLeft,
  Plus,
  Search,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function TransactionsPage() {
  const toast = useToast();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [syncing, setSyncing] = useState(false);

  // Issue Modal state
  const [issueOpen, setIssueOpen] = useState(false);
  const [students, setStudents] = useState([]);
  const [books, setBooks] = useState([]);
  const [issueForm, setIssueForm] = useState({
    studentId: '',
    bookId: '',
    notes: '',
  });
  const [issuing, setIssuing] = useState(false);

  // Return confirm state
  const [returnTarget, setReturnTarget] = useState(null);
  const [returning, setReturning] = useState(false);

  const loadTransactions = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (search.trim()) params.append('search', search.trim());
      const { data } = await api.get(`/borrow?${params.toString()}`);
      setRecords(data.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load borrowing transactions');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, toast]);

  useEffect(() => {
    const t = setTimeout(loadTransactions, 200);
    return () => clearTimeout(t);
  }, [loadTransactions]);

  useEffect(() => {
    const handler = () => loadTransactions();
    window.addEventListener('slms:refresh', handler);
    return () => window.removeEventListener('slms:refresh', handler);
  }, [loadTransactions]);

  const openIssueModal = async () => {
    setIssueOpen(true);
    try {
      const [stuRes, booksRes] = await Promise.all([
        api.get('/users?role=student&isActive=true'),
        api.get('/books?availability=available&limit=100'),
      ]);
      setStudents(stuRes.data.data || []);
      setBooks(booksRes.data.data || []);
    } catch {
      toast.error('Failed to load students or available books');
    }
  };

  const handleIssueSubmit = async (e) => {
    e.preventDefault();
    if (!issueForm.studentId || !issueForm.bookId) {
      toast.warning('Please select both a student and an available book');
      return;
    }
    setIssuing(true);
    try {
      const { data } = await api.post('/borrow/issue', issueForm);
      toast.success(data.message);
      setIssueOpen(false);
      setIssueForm({ studentId: '', bookId: '', notes: '' });
      loadTransactions();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not issue book');
    } finally {
      setIssuing(false);
    }
  };

  const handleConfirmReturn = async () => {
    if (!returnTarget) return;
    setReturning(true);
    try {
      const { data } = await api.post(`/borrow/return/${returnTarget._id}`);
      toast.success(data.message);
      setReturnTarget(null);
      loadTransactions();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to accept return');
    } finally {
      setReturning(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      await api.post('/borrow/sync-overdue');
      await loadTransactions();
      toast.success('Overdue fines and reminders synchronized');
    } catch {
      toast.error('Sync failed');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Book Issue & Return</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            14-day default loan period • Max 3 active books per student • ₹5/day overdue fine.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button onClick={handleSync} disabled={syncing} className="btn-secondary">
            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
            Sync Overdue
          </button>
          <button onClick={openIssueModal} className="btn-primary">
            <Plus className="w-4 h-4" />
            Issue Book
          </button>
        </div>
      </div>

      <div className="card p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'All Transactions' },
            { id: 'active', label: 'Active Loans' },
            { id: 'overdue', label: 'Overdue' },
            { id: 'returned', label: 'Returned' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setStatusFilter(t.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                statusFilter === t.id
                  ? 'bg-navy-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search book, ISBN, or student..."
            className="input-field pl-10"
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading transactions..." />
      ) : records.length === 0 ? (
        <EmptyState
          icon={ArrowRightLeft}
          title="No transactions found"
          description="Issue a book to a student or adjust your active status filters."
        />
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
                  <th className="py-3 px-5">Fine</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {records.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5">
                      <p className="font-semibold text-slate-900">{r.book?.title}</p>
                      <p className="text-xs text-slate-500 font-mono">
                        {r.book?.isbn} • Shelf {r.book?.shelfNumber}
                      </p>
                    </td>
                    <td className="py-3.5 px-5">
                      <p className="font-medium text-slate-800">{r.student?.name}</p>
                      <p className="text-xs text-slate-500">{r.student?.memberId}</p>
                    </td>
                    <td className="py-3.5 px-5 text-xs text-slate-600">
                      {new Date(r.issueDate).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3.5 px-5 text-xs text-slate-600">
                      {new Date(r.dueDate).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                      {r.returnDate && (
                        <span className="block text-[11px] text-emerald-600">
                          Ret:{' '}
                          {new Date(r.returnDate).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                          })}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-xs font-semibold tabular-nums">
                      {r.fineAmount > 0 ? (
                        <span className="text-rose-600">₹{r.fineAmount}</span>
                      ) : (
                        <span className="text-slate-400">₹0</span>
                      )}
                    </td>
                    <td className="py-3.5 px-5">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      {r.status !== 'returned' ? (
                        <button
                          onClick={() => setReturnTarget(r)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Accept Return
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Completed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Issue Book Modal */}
      <Modal
        isOpen={issueOpen}
        onClose={() => setIssueOpen(false)}
        title="Issue Book to Student"
        subtitle="Automatically sets a 14-day return deadline and validates the 3-book limit"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleIssueSubmit} className="space-y-4">
          <div>
            <label className="label-text">Select Student *</label>
            <select
              value={issueForm.studentId}
              onChange={(e) => setIssueForm({ ...issueForm, studentId: e.target.value })}
              className="input-field"
              required
            >
              <option value="">Choose a student...</option>
              {students.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name} ({s.memberId}) — {s.activeBorrowCount || 0}/3 active
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label-text">Select Available Book *</label>
            <select
              value={issueForm.bookId}
              onChange={(e) => setIssueForm({ ...issueForm, bookId: e.target.value })}
              className="input-field"
              required
            >
              <option value="">Choose an available book...</option>
              {books.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.title} ({b.availableQuantity} avail. • Shelf {b.shelfNumber})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label-text">Circulation Notes (Optional)</label>
            <input
              value={issueForm.notes}
              onChange={(e) => setIssueForm({ ...issueForm, notes: e.target.value })}
              placeholder="e.g. Semester textbook loan"
              className="input-field"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setIssueOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={issuing} className="btn-primary">
              {issuing ? 'Issuing...' : 'Confirm Issue (14 Days)'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(returnTarget)}
        onClose={() => setReturnTarget(null)}
        onConfirm={handleConfirmReturn}
        loading={returning}
        variant="primary"
        title="Accept Book Return"
        message={`Confirm return of "${returnTarget?.book?.title}" from ${returnTarget?.student?.name}?${
          returnTarget?.status === 'overdue'
            ? ` Note: Late fine of ₹${returnTarget.fineAmount} will be finalized.`
            : ''
        }`}
        confirmText="Confirm Return"
      />
    </div>
  );
}
