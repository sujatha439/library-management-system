import { useState } from 'react';
import { UserCircle, Lock, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState({
    name: user?.name || '',
    department: user?.department || '',
    semester: user?.semester || '',
    phone: user?.phone || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfile(profile);
      toast.success('Profile updated successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    setSavingPassword(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      toast.success('Password changed successfully');
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Profile & Security</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Manage your personal library profile and account credentials.
        </p>
      </div>

      <div className="card p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-navy-900 text-white flex items-center justify-center">
            <UserCircle className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg font-bold text-slate-900">{user?.name}</h2>
              <StatusBadge status={user?.role} />
            </div>
            <p className="text-sm text-slate-500">{user?.email}</p>
            <p className="text-xs font-mono text-indigo-700 mt-0.5">
              Member ID: {user?.memberId}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <h3 className="text-base font-bold text-slate-900 mb-4">Profile Details</h3>
          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <div>
              <label className="label-text">Full Name *</label>
              <input
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="label-text">Department</label>
              <input
                value={profile.department}
                onChange={(e) =>
                  setProfile({ ...profile, department: e.target.value })
                }
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Semester</label>
              <input
                value={profile.semester}
                onChange={(e) =>
                  setProfile({ ...profile, semester: e.target.value })
                }
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Phone Number</label>
              <input
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                className="input-field"
              />
            </div>
            <button type="submit" disabled={savingProfile} className="btn-primary">
              <Save className="w-4 h-4" />
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        </div>

        <div className="card p-6">
          <h3 className="text-base font-bold text-slate-900 mb-4">Change Password</h3>
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label className="label-text">Current Password *</label>
              <input
                type="password"
                value={passwords.currentPassword}
                onChange={(e) =>
                  setPasswords({ ...passwords, currentPassword: e.target.value })
                }
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="label-text">New Password *</label>
              <input
                type="password"
                minLength={6}
                value={passwords.newPassword}
                onChange={(e) =>
                  setPasswords({ ...passwords, newPassword: e.target.value })
                }
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="label-text">Confirm New Password *</label>
              <input
                type="password"
                minLength={6}
                value={passwords.confirmPassword}
                onChange={(e) =>
                  setPasswords({ ...passwords, confirmPassword: e.target.value })
                }
                className="input-field"
                required
              />
            </div>
            <button type="submit" disabled={savingPassword} className="btn-navy">
              <Lock className="w-4 h-4" />
              {savingPassword ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
