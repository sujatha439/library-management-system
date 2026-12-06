import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, ArrowLeft, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function SetupAdminPage() {
  const { setupFirstAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [hasAdmin, setHasAdmin] = useState(false);
  const [checking, setChecking] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    setupKey: '',
    department: 'Central Library Administration',
  });

  useEffect(() => {
    api
      .get('/auth/status')
      .then(({ data }) => setHasAdmin(Boolean(data.data?.hasAdmin)))
      .catch(() => {})
      .finally(() => setChecking(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await setupFirstAdmin(form);
      toast.success('First Admin account created successfully!');
      navigate('/admin', { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Admin setup failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 mb-4"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Login
        </Link>

        <div className="card p-6 sm:p-8">
          <div className="w-11 h-11 rounded-xl bg-navy-900 text-white flex items-center justify-center mb-4">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Initial Admin Setup</h2>
          <p className="text-sm text-slate-500 mt-1 mb-5">
            Create the first administrator account using your configured{' '}
            <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">ADMIN_SETUP_KEY</code>.
          </p>

          {checking ? (
            <p className="text-sm text-slate-500">Checking system status...</p>
          ) : hasAdmin ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-800">
              An administrator account already exists. Initial setup is locked for security.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label-text">Admin Name *</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="label-text">Admin Email *</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="label-text">Password *</label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="input-field"
                  minLength={6}
                  required
                />
              </div>
              <div>
                <label className="label-text">Admin Setup Key *</label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={form.setupKey}
                    onChange={(e) => setForm({ ...form, setupKey: e.target.value })}
                    placeholder="From backend .env ADMIN_SETUP_KEY"
                    className="input-field pl-10"
                    required
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="btn-navy w-full py-3"
              >
                {submitting ? 'Creating Admin...' : 'Create First Admin'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
