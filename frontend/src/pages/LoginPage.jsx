import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Library, ShieldCheck, BookOpenCheck, GraduationCap, Lock, Mail, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getRoleDashboardPath } from '../components/ProtectedRoute';
import AppFooter from '../components/AppFooter';
import api from '../services/api';

const PORTALS = [
  {
    id: 'all',
    label: 'Unified',
    icon: Library,
    expectedRole: null,
    hint: 'Sign in with any role account',
  },
  {
    id: 'student',
    label: 'Student',
    icon: GraduationCap,
    expectedRole: 'student',
    hint: 'Student portal for browsing, borrowing & fines',
    demoEmail: 'student@library.edu',
  },
  {
    id: 'librarian',
    label: 'Librarian',
    icon: BookOpenCheck,
    expectedRole: 'librarian',
    hint: 'Circulation desk, QR scan & returns',
    demoEmail: 'librarian@library.edu',
  },
  {
    id: 'admin',
    label: 'Admin',
    icon: ShieldCheck,
    expectedRole: 'admin',
    hint: 'Full system & catalog administration',
    demoEmail: 'admin@library.edu',
  },
];

export default function LoginPage({ defaultPortal = 'all' }) {
  const { login, isAuthenticated, user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [portal, setPortal] = useState(defaultPortal);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [hasAdmin, setHasAdmin] = useState(true);

  useEffect(() => {
    setPortal(defaultPortal);
  }, [defaultPortal]);

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(getRoleDashboardPath(user.role), { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  useEffect(() => {
    api
      .get('/auth/status')
      .then(({ data }) => setHasAdmin(data.data?.hasAdmin ?? true))
      .catch(() => {});
  }, []);

  const activePortal = PORTALS.find((p) => p.id === portal) || PORTALS[0];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      toast.warning('Please enter both email and password');
      return;
    }

    setSubmitting(true);
    try {
      const loggedUser = await login({
        email,
        password,
        ...(activePortal.expectedRole
          ? { expectedRole: activePortal.expectedRole }
          : {}),
      });
      toast.success(`Welcome back, ${loggedUser.name}!`);
      navigate(getRoleDashboardPath(loggedUser.role), { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed. Check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('Password@123');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left Brand Panel */}
      <div className="lg:w-5/12 bg-navy-900 text-white p-8 sm:p-12 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-indigo-500/20 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg">
            <Library className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">LibraFlow</h1>
            <p className="text-xs text-indigo-300 font-medium">
              Smart Library Management System
            </p>
          </div>
        </div>

        <div className="relative z-10 my-10 lg:my-0 space-y-6">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-indigo-200 text-xs font-semibold">
            Role-Based Academic Library Platform
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold leading-tight">
            Modern circulation, QR cataloging & real-time analytics.
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed max-w-md">
            Manage books, track 14-day borrowings, automate ₹5/day overdue fines,
            coordinate waiting queues, and scan QR book labels seamlessly.
          </p>

          <div className="grid grid-cols-3 gap-3 pt-2 max-w-md">
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <p className="text-lg font-bold text-white">QR</p>
              <p className="text-[11px] text-slate-300">Instant Scan</p>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <p className="text-lg font-bold text-white">3 Max</p>
              <p className="text-[11px] text-slate-300">14-Day Loans</p>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <p className="text-lg font-bold text-white">₹5/day</p>
              <p className="text-[11px] text-slate-300">Auto Fines</p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          Secure JWT Authentication • Role-Based Access Control
        </p>
      </div>

      {/* Right Login Card */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-slate-900">Sign in to your portal</h2>
            <p className="text-sm text-slate-500 mt-1">{activePortal.hint}</p>
          </div>

          {/* Portal Selector Tabs */}
          <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-200/70 rounded-xl mb-6">
            {PORTALS.map((p) => {
              const Icon = p.icon;
              const active = portal === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPortal(p.id)}
                  className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-all ${
                    active
                      ? 'bg-white text-navy-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{p.label}</span>
                </button>
              );
            })}
          </div>

          <div className="card p-6 sm:p-7">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label-text">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@library.edu"
                    className="input-field pl-10"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="label-text">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="input-field pl-10"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary w-full py-3"
              >
                {submitting ? 'Signing in...' : `Sign In${activePortal.expectedRole ? ` as ${activePortal.label}` : ''}`}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Demo quick-fill helper */}
            <div className="mt-6 pt-5 border-t border-slate-100">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
                Demo Quick Fill (Password: Password@123)
              </p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPortal('admin');
                    fillDemo('admin@library.edu');
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Admin Demo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPortal('librarian');
                    fillDemo('librarian@library.edu');
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Librarian Demo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPortal('student');
                    fillDemo('student@library.edu');
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Student Demo
                </button>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span>
              New student?{' '}
              <Link
                to="/register"
                className="font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Create Student Account
              </Link>
            </span>
            {!hasAdmin && (
              <Link
                to="/setup-admin"
                className="font-semibold text-navy-800 hover:underline"
              >
                Initial Admin Setup
              </Link>
            )}
          </div>
          <AppFooter className="mt-8 border-t border-slate-200/70" />
        </div>
      </div>
    </div>
  );
}
