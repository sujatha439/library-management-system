const VARIANT_CLASSES = {
  issued: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  returned: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  overdue: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  waiting: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  notified: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  fulfilled: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  cancelled: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  expired: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  pending: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  paid: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  waived: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  admin: 'bg-navy-50 text-navy-800 ring-navy-700/20',
  librarian: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  student: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  active: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  inactive: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  available: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  unavailable: 'bg-amber-50 text-amber-700 ring-amber-600/20',
};

export default function StatusBadge({ status, label }) {
  const key = String(status || '').toLowerCase();
  const classes =
    VARIANT_CLASSES[key] || 'bg-slate-100 text-slate-700 ring-slate-500/20';

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ring-1 ring-inset ${classes}`}
    >
      {label || status}
    </span>
  );
}
