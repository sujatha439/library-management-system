import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Library, ArrowLeft, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function RegisterPage() {
  const { registerStudent } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    memberId: '',
    department: 'Computer Science & Engineering',
    semester: '1st Semester',
    phone: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) {
      toast.warning('Password must be at least 6 characters');
      return;
    }
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setSubmitting(true);
    try {
      await registerStudent({
        name: form.name,
        email: form.email,
        password: form.password,
        memberId: form.memberId || undefined,
        department: form.department,
        semester: form.semester,
        phone: form.phone,
      });
      toast.success('Student account created! Welcome to LibraFlow.');
      navigate('/student', { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-lg">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-navy-900 flex items-center justify-center text-white">
              <Library className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 leading-none">LibraFlow</h1>
              <p className="text-xs text-slate-500 mt-0.5">Student Registration</p>
            </div>
          </div>
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Login
          </Link>
        </div>

        <div className="card p-6 sm:p-8">
          <h2 className="text-xl font-bold text-slate-900">Create Student Account</h2>
          <p className="text-sm text-slate-500 mt-1 mb-6">
            Register to browse the catalog, reserve unavailable books, and track deadlines.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label-text">Full Name *</label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="e.g. Aarav Patel"
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="label-text">Student Roll / ID</label>
                <input
                  name="memberId"
                  value={form.memberId}
                  onChange={handleChange}
                  placeholder="Optional (auto-generated)"
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="label-text">Email Address *</label>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="student@college.edu"
                className="input-field"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label-text">Department</label>
                <input
                  name="department"
                  value={form.department}
                  onChange={handleChange}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-text">Semester</label>
                <select
                  name="semester"
                  value={form.semester}
                  onChange={handleChange}
                  className="input-field"
                >
                  {[
                    '1st Semester',
                    '2nd Semester',
                    '3rd Semester',
                    '4th Semester',
                    '5th Semester',
                    '6th Semester',
                    '7th Semester',
                    '8th Semester',
                  ].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="label-text">Phone Number</label>
              <input
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="+91 98765 43210"
                className="input-field"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label-text">Password *</label>
                <input
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Min 6 characters"
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="label-text">Confirm Password *</label>
                <input
                  type="password"
                  name="confirmPassword"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  placeholder="Re-enter password"
                  className="input-field"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full py-3 mt-2"
            >
              <UserPlus className="w-4 h-4" />
              {submitting ? 'Creating Account...' : 'Register as Student'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
