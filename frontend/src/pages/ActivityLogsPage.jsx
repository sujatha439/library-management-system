import { useState, useEffect, useCallback } from 'react';
import { Activity } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function ActivityLogsPage() {
  const toast = useToast();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [entityType, setEntityType] = useState('all');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(
        `/reports/activity-logs${entityType !== 'all' ? `?entityType=${entityType}` : ''}`
      );
      setLogs(data.data || []);
    } catch {
      toast.error('Failed to load activity logs');
    } finally {
      setLoading(false);
    }
  }, [entityType, toast]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">System Activity Logs</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Audit trail of book updates, circulation transactions, fines, and authentication events.
          </p>
        </div>

        <select
          value={entityType}
          onChange={(e) => setEntityType(e.target.value)}
          className="input-field sm:w-48"
        >
          <option value="all">All Entities</option>
          <option value="Book">Books</option>
          <option value="BorrowRecord">Borrowing</option>
          <option value="Reservation">Reservations</option>
          <option value="Fine">Fines</option>
          <option value="User">Users</option>
          <option value="Category">Categories</option>
          <option value="Auth">Auth</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading activity logs..." />
      ) : logs.length === 0 ? (
        <EmptyState icon={Activity} title="No activity logs yet" />
      ) : (
        <div className="card divide-y divide-slate-100">
          {logs.map((log) => (
            <div
              key={log._id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-navy-50 text-navy-800 text-[11px] font-mono font-bold">
                    {log.action}
                  </span>
                  <span className="text-xs font-semibold text-indigo-600">
                    {log.entityType}
                  </span>
                </div>
                <p className="text-sm text-slate-800">{log.description}</p>
                <p className="text-xs text-slate-500">
                  Actor: {log.user?.name || 'System'}{' '}
                  {log.user?.role && <StatusBadge status={log.user.role} />}
                </p>
              </div>
              <span className="text-xs text-slate-400 shrink-0">
                {new Date(log.createdAt).toLocaleString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
