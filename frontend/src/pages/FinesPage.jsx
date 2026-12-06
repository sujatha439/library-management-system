import { useState, useEffect, useCallback } from 'react';
import { IndianRupee, Search, CheckCircle2, Ban } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function FinesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const isStaff = user?.role === 'admin' || user?.role === 'librarian';
  const isAdmin = user?.role === 'admin';

  const [fines, setFines] = useState([]);
  const [summary, setSummary] = useState({ pendingAmount: 0, paidAmount: 0, waivedAmount: 0 });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Payment modal
  const [payTarget, setPayTarget] = useState(null);
  const [payForm, setPayForm] = useState({
    paymentMethod: 'upi',
    transactionRef: '',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const loadFines = useCallback(async () => {
    try {
      const endpoint = isStaff ? '/fines' : '/fines/my';
      const params = new URLSearchParams();
      if (isStaff && statusFilter !== 'all') params.append('status', statusFilter);
      if (isStaff && search.trim()) params.append('search', search.trim());

      const { data } = await api.get(
        `${endpoint}${params.toString() ? `?${params.toString()}` : ''}`
      );
      let list = data.data || [];
      if (!isStaff && statusFilter !== 'all') {
        list = list.filter((f) => f.status === statusFilter);
      }
      setFines(list);
      setSummary(data.summary || { pendingAmount: 0, paidAmount: 0, waivedAmount: 0 });
    } catch {
      toast.error('Failed to load fines');
    } finally {
      setLoading(false);
    }
  }, [isStaff, statusFilter, search, toast]);

  useEffect(() => {
    const t = setTimeout(loadFines, 200);
    return () => clearTimeout(t);
  }, [loadFines]);

  const handleMarkPaid = async (e) => {
    e.preventDefault();
    if (!payTarget) return;
    setSubmitting(true);
    try {
      const { data } = await api.patch(`/fines/${payTarget._id}/pay`, payForm);
      toast.success(data.message);
      setPayTarget(null);
      setPayForm({ paymentMethod: 'upi', transactionRef: '', notes: '' });
      loadFines();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payment update failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWaive = async (fine) => {
    try {
      const { data } = await api.patch(`/fines/${fine._id}/waive`, {
        notes: 'Waived by administrator',
      });
      toast.success(data.message);
      loadFines();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to waive fine');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          {isStaff ? 'Fine Management & Payment History' : 'My Fines & Payment History'}
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Overdue books accrue late fees automatically at ₹5 per day.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Pending Fines"
          value={`₹${summary.pendingAmount || 0}`}
          icon={IndianRupee}
          accent="rose"
        />
        <StatCard
          title="Collected / Paid"
          value={`₹${summary.paidAmount || 0}`}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Total Records"
          value={fines.length}
          icon={IndianRupee}
          accent="navy"
        />
      </div>

      <div className="card p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex flex-wrap gap-1.5">
          {['all', 'pending', 'paid', 'waived'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold capitalize transition-colors ${
                statusFilter === st
                  ? 'bg-navy-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {isStaff && (
          <div className="relative sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student or book..."
              className="input-field pl-10"
            />
          </div>
        )}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading fine records..." />
      ) : fines.length === 0 ? (
        <EmptyState
          icon={IndianRupee}
          title="No fine records found"
          description="All library accounts are clear of matching late fees."
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {isStaff && <th className="py-3 px-5">Student</th>}
                  <th className="py-3 px-5">Book</th>
                  <th className="py-3 px-5">Overdue Days</th>
                  <th className="py-3 px-5">Amount</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5">Payment Details</th>
                  {isStaff && <th className="py-3 px-5 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {fines.map((f) => (
                  <tr key={f._id} className="hover:bg-slate-50/70">
                    {isStaff && (
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-slate-900">{f.student?.name}</p>
                        <p className="text-xs text-slate-500">{f.student?.memberId}</p>
                      </td>
                    )}
                    <td className="py-3.5 px-5">
                      <p className="font-medium text-slate-900">{f.book?.title}</p>
                      <p className="text-xs text-slate-500 font-mono">{f.book?.isbn}</p>
                    </td>
                    <td className="py-3.5 px-5 text-xs text-slate-700">
                      {f.daysOverdue} day(s) × ₹{f.ratePerDay}
                    </td>
                    <td className="py-3.5 px-5 font-bold text-slate-900 tabular-nums">
                      ₹{f.amount}
                    </td>
                    <td className="py-3.5 px-5">
                      <StatusBadge status={f.status} />
                    </td>
                    <td className="py-3.5 px-5 text-xs text-slate-500">
                      {f.status === 'paid' ? (
                        <div>
                          <span className="uppercase font-semibold text-emerald-700">
                            {f.paymentMethod}
                          </span>
                          {f.transactionRef && ` • ${f.transactionRef}`}
                          <span className="block text-[11px]">
                            {new Date(f.paidAt).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                        </div>
                      ) : f.status === 'waived' ? (
                        <span>{f.notes || 'Waived'}</span>
                      ) : (
                        <span>Unpaid</span>
                      )}
                    </td>
                    {isStaff && (
                      <td className="py-3.5 px-5 text-right">
                        {f.status === 'pending' ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => setPayTarget(f)}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                            >
                              Mark Paid
                            </button>
                            {isAdmin && (
                              <button
                                onClick={() => handleWaive(f)}
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                                title="Waive Fine"
                              >
                                <Ban className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Settled</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        isOpen={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        title="Record Fine Payment"
        subtitle={`Collect ₹${payTarget?.amount || 0} from ${payTarget?.student?.name || ''}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleMarkPaid} className="space-y-4">
          <div>
            <label className="label-text">Payment Method</label>
            <select
              value={payForm.paymentMethod}
              onChange={(e) =>
                setPayForm({ ...payForm, paymentMethod: e.target.value })
              }
              className="input-field"
            >
              <option value="upi">UPI</option>
              <option value="cash">Cash</option>
              <option value="card">Card</option>
            </select>
          </div>
          <div>
            <label className="label-text">Transaction / Receipt Reference</label>
            <input
              value={payForm.transactionRef}
              onChange={(e) =>
                setPayForm({ ...payForm, transactionRef: e.target.value })
              }
              placeholder="e.g. UPI-991827 or RCPT-04"
              className="input-field font-mono"
            />
          </div>
          <div>
            <label className="label-text">Remarks</label>
            <input
              value={payForm.notes}
              onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })}
              placeholder="Cleared at circulation desk"
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setPayTarget(null)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Recording...' : `Confirm ₹${payTarget?.amount} Paid`}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
