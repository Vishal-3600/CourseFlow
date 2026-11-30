import { useState } from 'react';
import { User, Lock, Save, KeyRound, AlertCircle } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';

export default function AccountSettingsPage() {
  const { user, setUser } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    setSavingProfile(true);
    try {
      const res = await api.put('/auth/profile', { name, email });
      setUser(res.data);
      setFeedback('Profile updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setFeedback('Password changed successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to change password.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <AppLayout breadcrumb="Account Settings">
      <div className="mb-6">
        <div className="text-[11px] font-bold tracking-[1.8px] text-[#245bd6] uppercase mb-1">
          SECURITY &amp; PROFILE
        </div>
        <h1 className="text-3xl font-extrabold text-[#182230] tracking-[-0.04em]">Account Settings</h1>
        <p className="text-sm text-[#64748b] mt-1">
          Update your profile details or change your password anytime.
        </p>
      </div>

      {error && (
        <div className="mb-4 p-3.5 rounded-[14px] bg-rose-50 border border-rose-200 flex items-start gap-2 text-sm text-rose-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
      {feedback && (
        <div className="mb-4 p-3.5 rounded-[14px] bg-[#dcf5e6] border border-[#9bd7b0] text-sm text-[#116b37]">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Form */}
        <div className="glass p-6">
          <div className="flex items-center gap-2 mb-4">
            <User className="w-4 h-4 text-[#245bd6]" />
            <h2 className="text-base font-bold text-[#182230]">Profile Information</h2>
          </div>
          <form onSubmit={handleProfileSave} className="flex flex-col gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#182230] mb-1.5">Full Name</label>
              <input
                type="text"
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-10 px-3.5 rounded-[13px] border border-[#cbd5e1] bg-[#f7f9fc] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#182230] mb-1.5">Email Address</label>
              <input
                type="email"
                required
                maxLength={190}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-10 px-3.5 rounded-[13px] border border-[#cbd5e1] bg-[#f7f9fc] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#182230] mb-1.5">Role</label>
              <input
                type="text"
                disabled
                value={user?.role || ''}
                className="w-full h-10 px-3.5 rounded-[13px] border border-[#dce2ea] bg-slate-100 text-sm opacity-75"
              />
            </div>
            <button type="submit" disabled={savingProfile} className="forma-btn-primary self-start">
              <Save className="w-4 h-4" />
              <span>{savingProfile ? 'Saving...' : 'Save Profile'}</span>
            </button>
          </form>
        </div>

        {/* Change Password Form */}
        <div className="glass p-6">
          <div className="flex items-center gap-2 mb-4">
            <KeyRound className="w-4 h-4 text-[#245bd6]" />
            <h2 className="text-base font-bold text-[#182230]">Change Password</h2>
          </div>
          <form onSubmit={handlePasswordChange} className="flex flex-col gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#182230] mb-1.5">Current Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#64748b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full h-10 pl-10 pr-3.5 rounded-[13px] border border-[#cbd5e1] bg-[#f7f9fc] text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#182230] mb-1.5">
                New Password (min. 6 characters)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full h-10 px-3.5 rounded-[13px] border border-[#cbd5e1] bg-[#f7f9fc] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#182230] mb-1.5">Confirm New Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full h-10 px-3.5 rounded-[13px] border border-[#cbd5e1] bg-[#f7f9fc] text-sm"
              />
            </div>
            <button type="submit" disabled={savingPassword} className="forma-btn-primary self-start">
              <KeyRound className="w-4 h-4" />
              <span>{savingPassword ? 'Updating...' : 'Update Password'}</span>
            </button>
          </form>
        </div>
      </div>
    </AppLayout>
  );
}
