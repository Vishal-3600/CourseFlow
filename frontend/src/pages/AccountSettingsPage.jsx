import { useEffect, useState } from 'react';
import { User, Lock, Save, KeyRound, AlertCircle, Send, Clock, CheckCircle2, XCircle } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';

export default function AccountSettingsPage() {
  const { user, setUser } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  // Admin direct profile edit state
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Instructor/Learner profile change request state
  const [requestedName, setRequestedName] = useState(user?.name || '');
  const [requestedEmail, setRequestedEmail] = useState(user?.email || '');
  const [reason, setReason] = useState('');
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [requests, setRequests] = useState([]);

  // Password change state (all roles)
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadMyRequests = async () => {
    if (isAdmin) return;
    try {
      const res = await api.get('/auth/profile-change-requests/me');
      setRequests(res.data || []);
    } catch {
      // Ignore silent load error
    }
  };

  useEffect(() => {
    loadMyRequests();
  }, [isAdmin]);

  const hasPendingRequest = requests.some((r) => r.status === 'PENDING');

  const handleAdminProfileSave = async (e) => {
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

  const handleRequestProfileChange = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    setSubmittingRequest(true);
    try {
      await api.post('/auth/profile-change-request', {
        requestedName,
        requestedEmail,
        reason,
      });
      setReason('');
      setFeedback('Profile change request submitted. An administrator will review it shortly.');
      await loadMyRequests();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit profile change request.');
    } finally {
      setSubmittingRequest(false);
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
      setFeedback('Password changed successfully. A confirmation message has been sent to your email.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to change password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const statusBadge = (status) => {
    if (status === 'APPROVED') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#dcf5e6] text-[#116b37]">
          <CheckCircle2 className="w-3.5 h-3.5" /> Approved
        </span>
      );
    }
    if (status === 'REJECTED') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700">
          <XCircle className="w-3.5 h-3.5" /> Rejected
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700">
        <Clock className="w-3.5 h-3.5" /> Pending Admin Approval
      </span>
    );
  };

  return (
    <AppLayout breadcrumb="Account Settings">
      <div className="mb-6">
        <div className="text-[11px] font-bold tracking-[1.8px] text-[#245bd6] uppercase mb-1">
          SECURITY &amp; PROFILE
        </div>
        <h1 className="text-3xl font-extrabold text-[#182230] tracking-[-0.04em]">Account Settings</h1>
        <p className="text-sm text-[#64748b] mt-1">
          {isAdmin
            ? 'Update your administrator profile details or change your password anytime.'
            : 'Change your password anytime or request an administrator-approved update to your name or email.'}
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
        {/* Profile Card */}
        {isAdmin ? (
          <div className="glass p-6">
            <div className="flex items-center gap-2 mb-4">
              <User className="w-4 h-4 text-[#245bd6]" />
              <h2 className="text-base font-bold text-[#182230]">Profile Information</h2>
            </div>
            <form onSubmit={handleAdminProfileSave} className="flex flex-col gap-4">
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
        ) : (
          <div className="glass p-6">
            <div className="flex items-center gap-2 mb-4">
              <User className="w-4 h-4 text-[#245bd6]" />
              <h2 className="text-base font-bold text-[#182230]">Profile Information</h2>
            </div>

            {/* Read-only current details */}
            <div className="grid grid-cols-1 gap-3 mb-5 pb-5 border-b border-black/10">
              <div>
                <label className="block text-xs font-semibold text-[#64748b] mb-1">Current Full Name</label>
                <input
                  type="text"
                  disabled
                  value={user?.name || ''}
                  className="w-full h-10 px-3.5 rounded-[13px] border border-[#dce2ea] bg-slate-100 text-sm opacity-80"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#64748b] mb-1">Current Email Address</label>
                <input
                  type="text"
                  disabled
                  value={user?.email || ''}
                  className="w-full h-10 px-3.5 rounded-[13px] border border-[#dce2ea] bg-slate-100 text-sm opacity-80"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#64748b] mb-1">Role</label>
                <input
                  type="text"
                  disabled
                  value={user?.role || ''}
                  className="w-full h-10 px-3.5 rounded-[13px] border border-[#dce2ea] bg-slate-100 text-sm opacity-80"
                />
              </div>
            </div>

            {/* Request to change name / email */}
            <div className="mb-3">
              <h3 className="text-sm font-bold text-[#182230]">Request Name or Email Change</h3>
              <p className="text-xs text-[#64748b] mt-0.5">
                Changes take effect only after Admin approval. Once approved, you must sign in with your new email ID.
              </p>
            </div>

            <form onSubmit={handleRequestProfileChange} className="flex flex-col gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#182230] mb-1.5">New Full Name</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  disabled={hasPendingRequest}
                  value={requestedName}
                  onChange={(e) => setRequestedName(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-[13px] border border-[#cbd5e1] bg-[#f7f9fc] text-sm disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#182230] mb-1.5">New Email Address</label>
                <input
                  type="email"
                  required
                  maxLength={255}
                  disabled={hasPendingRequest}
                  value={requestedEmail}
                  onChange={(e) => setRequestedEmail(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-[13px] border border-[#cbd5e1] bg-[#f7f9fc] text-sm disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#182230] mb-1.5">Reason (optional)</label>
                <input
                  type="text"
                  maxLength={500}
                  disabled={hasPendingRequest}
                  placeholder="e.g. Updated work email or legal name"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-[13px] border border-[#cbd5e1] bg-[#f7f9fc] text-sm disabled:opacity-60"
                />
              </div>
              <button
                type="submit"
                disabled={submittingRequest || hasPendingRequest}
                className="forma-btn-primary self-start disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                <span>
                  {hasPendingRequest
                    ? 'Pending Request Active'
                    : submittingRequest
                      ? 'Submitting...'
                      : 'Request Change'}
                </span>
              </button>
            </form>
          </div>
        )}

        {/* Change Password Form */}
        <div className="glass p-6 self-start">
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

      {/* Request History for Instructor / Learner */}
      {!isAdmin && requests.length > 0 && (
        <div className="glass p-6 mt-6">
          <h2 className="text-base font-bold text-[#182230] mb-4">My Profile Change Requests</h2>
          <div className="flex flex-col gap-3">
            {requests.map((req) => (
              <div
                key={req.id}
                className="p-4 rounded-[14px] border border-black/10 bg-white/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-semibold text-[#182230]">
                    {req.currentName} ({req.currentEmail}) &rarr; {req.requestedName} ({req.requestedEmail})
                  </div>
                  {req.reason && (
                    <div className="text-xs text-[#64748b] mt-1">Reason: {req.reason}</div>
                  )}
                  {req.reviewNote && (
                    <div className="text-xs text-[#64748b] mt-1">Admin Note: {req.reviewNote}</div>
                  )}
                  <div className="text-[11px] text-[#64748b] mt-1">
                    Submitted {new Date(req.createdAt).toLocaleString()}
                  </div>
                </div>
                <div className="shrink-0">{statusBadge(req.status)}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </AppLayout>
  );
}
