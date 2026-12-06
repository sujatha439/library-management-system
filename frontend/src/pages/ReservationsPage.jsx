import { useState, useEffect, useCallback } from 'react';
import { CalendarClock, BellRing, CheckCircle2, XCircle } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function ReservationsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const isStaff = user?.role === 'admin' || user?.role === 'librarian';

  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadReservations = useCallback(async () => {
    try {
      const endpoint = isStaff
        ? `/reservations${statusFilter !== 'all' ? `?status=${statusFilter}` : ''}`
        : '/reservations/my';
      const { data } = await api.get(endpoint);
      let items = data.data || [];
      if (!isStaff && statusFilter !== 'all') {
        items = items.filter((i) => i.status === statusFilter);
      }
      setReservations(items);
    } catch {
      toast.error('Failed to load reservations');
    } finally {
      setLoading(false);
    }
  }, [isStaff, statusFilter, toast]);

  useEffect(() => {
    loadReservations();
  }, [loadReservations]);

  const handleNotify = async (id) => {
    try {
      const { data } = await api.patch(`/reservations/${id}/notify`);
      toast.success(data.message);
      loadReservations();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not notify student');
    }
  };

  const handleFulfill = async (id) => {
    try {
      const { data } = await api.patch(`/reservations/${id}/fulfill`);
      toast.success(data.message);
      loadReservations();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not fulfill reservation');
    }
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const { data } = await api.patch(`/reservations/${cancelTarget._id}/cancel`);
      toast.success(data.message);
      setCancelTarget(null);
      loadReservations();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not cancel reservation');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          {isStaff ? 'Reservations & Waiting Queue' : 'My Book Reservations'}
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Automatic FIFO waiting queue. Next student is notified immediately when a copy is returned.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {['all', 'waiting', 'notified', 'fulfilled', 'cancelled'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold capitalize transition-colors ${
              statusFilter === st
                ? 'bg-navy-900 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading reservations..." />
      ) : reservations.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No reservations found"
          description={
            isStaff
              ? 'No book reservations match the selected filter.'
              : 'You can reserve any currently unavailable book from the Library Catalog.'
          }
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-5">Queue</th>
                  <th className="py-3 px-5">Book</th>
                  {isStaff && <th className="py-3 px-5">Student</th>}
                  <th className="py-3 px-5">Requested On</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {reservations.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 font-mono text-xs font-bold text-indigo-700">
                      {r.queuePosition ? `#${r.queuePosition}` : '—'}
                    </td>
                    <td className="py-3.5 px-5">
                      <p className="font-semibold text-slate-900">{r.book?.title}</p>
                      <p className="text-xs text-slate-500">
                        {r.book?.author} • Shelf {r.book?.shelfNumber} (
                        {r.book?.availableQuantity} avail.)
                      </p>
                    </td>
                    {isStaff && (
                      <td className="py-3.5 px-5">
                        <p className="font-medium text-slate-800">{r.student?.name}</p>
                        <p className="text-xs text-slate-500">{r.student?.memberId}</p>
                      </td>
                    )}
                    <td className="py-3.5 px-5 text-xs text-slate-600">
                      {new Date(r.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3.5 px-5">
                      <StatusBadge status={r.status} />
                      {r.status === 'notified' && r.expiresAt && (
                        <span className="block text-[11px] text-sky-700 mt-1">
                          Hold until{' '}
                          {new Date(r.expiresAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                          })}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {isStaff && r.status === 'waiting' && (
                          <button
                            onClick={() => handleNotify(r._id)}
                            className="px-2.5 py-1.5 rounded-lg bg-sky-50 text-sky-700 text-xs font-semibold hover:bg-sky-100 inline-flex items-center gap-1"
                          >
                            <BellRing className="w-3.5 h-3.5" />
                            Notify
                          </button>
                        )}
                        {isStaff && ['waiting', 'notified'].includes(r.status) && (
                          <button
                            onClick={() => handleFulfill(r._id)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100 inline-flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Fulfill
                          </button>
                        )}
                        {['waiting', 'notified'].includes(r.status) && (
                          <button
                            onClick={() => setCancelTarget(r)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100 inline-flex items-center gap-1"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancel}
        loading={cancelling}
        title="Cancel Reservation"
        message={`Cancel reservation for "${cancelTarget?.book?.title}"?`}
        confirmText="Cancel Reservation"
      />
    </div>
  );
}
