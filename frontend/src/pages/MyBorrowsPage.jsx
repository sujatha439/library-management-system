import { useState, useEffect, useCallback } from 'react';
import { BookOpen, Clock, AlertTriangle } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import BookCover from '../components/BookCover';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function MyBorrowsPage() {
  const toast = useToast();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('active'); // 'active' | 'history'

  const loadBorrows = useCallback(async () => {
    try {
      const { data } = await api.get('/borrow/my');
      setRecords(data.data || []);
    } catch {
      toast.error('Failed to load your borrowing records');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadBorrows();
  }, [loadBorrows]);

  const active = records.filter((r) => r.status !== 'returned');
  const history = records.filter((r) => r.status === 'returned');
  const list = tab === 'active' ? active : history;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Borrowed Books</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          View active loans, return deadlines, and your complete borrowing history.
        </p>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => setTab('active')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
            tab === 'active'
              ? 'bg-navy-900 text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          Currently Borrowed ({active.length} / 3)
        </button>
        <button
          onClick={() => setTab('history')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
            tab === 'history'
              ? 'bg-navy-900 text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          Borrowing History ({history.length})
        </button>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading your books..." />
      ) : list.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={
            tab === 'active'
              ? 'No books currently borrowed'
              : 'No returned book history yet'
          }
          description="Visit the library circulation desk or browse the catalog to find your next read."
        />
      ) : (
        <div className="space-y-3">
          {list.map((r) => {
            const daysLeft = Math.ceil(
              (new Date(r.dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
            );
            return (
              <div
                key={r._id}
                className="card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <BookCover
                    src={r.book?.coverImage}
                    title={r.book?.title}
                    className="w-16 h-24"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={r.status} />
                      <span className="text-xs font-mono text-slate-500">
                        Shelf {r.book?.shelfNumber}
                      </span>
                    </div>
                    <h3 className="font-bold text-slate-900 text-base mt-1.5">
                      {r.book?.title}
                    </h3>
                    <p className="text-xs text-slate-500">
                      by {r.book?.author} • ISBN: {r.book?.isbn}
                    </p>
                    <p className="text-xs text-slate-500 mt-2">
                      Issued:{' '}
                      {new Date(r.issueDate).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}{' '}
                      • Due:{' '}
                      <span className="font-semibold text-slate-700">
                        {new Date(r.dueDate).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                      {r.returnDate && (
                        <>
                          {' '}
                          • Returned:{' '}
                          <span className="font-semibold text-emerald-700">
                            {new Date(r.returnDate).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                </div>

                <div className="sm:text-right shrink-0">
                  {r.status === 'overdue' ? (
                    <div className="inline-flex sm:flex-col sm:items-end items-center gap-2 text-rose-700 bg-rose-50 border border-rose-200 px-3.5 py-2 rounded-xl">
                      <div className="flex items-center gap-1.5 text-xs font-bold">
                        <AlertTriangle className="w-4 h-4" />
                        Overdue by {Math.abs(daysLeft)} day(s)
                      </div>
                      <span className="text-xs font-semibold">
                        Accrued Fine: ₹{r.fineAmount}
                      </span>
                    </div>
                  ) : r.status === 'issued' ? (
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 px-3 py-2 rounded-xl">
                      <Clock className="w-4 h-4" />
                      {daysLeft <= 0 ? 'Due Today' : `${daysLeft} day(s) remaining`}
                    </div>
                  ) : (
                    r.fineAmount > 0 && (
                      <span className="text-xs font-semibold text-slate-600">
                        Late Fine: ₹{r.fineAmount}
                      </span>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
