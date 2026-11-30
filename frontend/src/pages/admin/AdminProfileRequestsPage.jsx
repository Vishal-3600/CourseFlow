import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Clock, AlertCircle, UserCheck } from 'lucide-react';
import AppLayout from '../../components/AppLayout';
import api from '../../api/client';

export default function AdminProfileRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState({});
  const [processingId, setProcessingId] = useState(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadRequests = async (filter = statusFilter) => {
    setLoading(true);
    setError('');
    try {
      const params = filter === 'ALL' ? {} : { status: filter };
      const res = await api.get('/admin/profile-change-requests', { params });
      setRequests(res.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load profile change requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests(statusFilter);
  }, [statusFilter]);

  const handleAction = async (id, action) => {
    setError('');
    setFeedback('');
    setProcessingId(id);
    try {
      await api.post(`/admin/profile-change-requests/${id}/${action}`, {
        reviewNote: notes[id] || '',
      });
      setFeedback(
        action === 'approve'
          ? 'Profile change approved. The user details were updated and an approval notification was sent to their email.'
          : 'Profile change request rejected and notification sent.'
      );
      await loadRequests(statusFilter);
    } catch (err) {
      setError(err.response?.data?.message || `Failed to ${action} request.`);
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <AppLayout breadcrumb="Profile Requests">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold tracking-[1.8px] text-[#245bd6] uppercase mb-1">
            ADMINISTRATION
          </div>
          <h1 className="text-3xl font-extrabold text-[#182230] tracking-[-0.04em]">
            Profile Change Requests
          </h1>
          <p className="text-sm text-[#64748b] mt-1">
            Review and approve instructor or learner requests to update their name and email ID.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {['PENDING', 'APPROVED', 'REJECTED', 'ALL'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3.5 py-2 rounded-[12px] text-xs font-semibold transition ${
                statusFilter === tab
                  ? 'bg-[#245bd6] text-white shadow-[0_6px_14px_#245bd633]'
                  : 'glass text-[#182230] hover:bg-white/80'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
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

      {loading ? (
        <div className="glass p-8 text-center text-sm text-[#64748b]">Loading requests...</div>
      ) : requests.length === 0 ? (
        <div className="glass p-10 text-center">
          <UserCheck className="w-8 h-8 text-[#64748b] mx-auto mb-2 opacity-60" />
          <div className="text-sm font-semibold text-[#182230]">
            No {statusFilter === 'ALL' ? '' : statusFilter.toLowerCase()} profile change requests
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {requests.map((req) => (
            <div key={req.id} className="glass p-5 flex flex-col gap-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#245bd6]/10 text-[#245bd6]">
                      {req.userRole}
                    </span>
                    <span className="text-xs text-[#64748b]">
                      Requested {new Date(req.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-[#182230]">
                    {req.currentName} ({req.currentEmail}) &rarr; {req.requestedName} ({req.requestedEmail})
                  </div>
                  {req.reason && (
                    <div className="text-xs text-[#64748b] mt-1">Reason: {req.reason}</div>
                  )}
                </div>

                <div>
                  {req.status === 'PENDING' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700">
                      <Clock className="w-3.5 h-3.5" /> Pending
                    </span>
                  )}
                  {req.status === 'APPROVED' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#dcf5e6] text-[#116b37]">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approved
                    </span>
                  )}
                  {req.status === 'REJECTED' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700">
                      <XCircle className="w-3.5 h-3.5" /> Rejected
                    </span>
                  )}
                </div>
              </div>

              {req.status === 'PENDING' ? (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-3 border-t border-black/10">
                  <input
                    type="text"
                    placeholder="Optional admin note..."
                    maxLength={500}
                    value={notes[req.id] || ''}
                    onChange={(e) => setNotes((prev) => ({ ...prev, [req.id]: e.target.value }))}
                    className="flex-1 h-9 px-3 rounded-[12px] border border-[#cbd5e1] bg-[#f7f9fc] text-xs"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={processingId === req.id}
                      onClick={() => handleAction(req.id, 'approve')}
                      className="forma-btn-primary h-9 px-4 text-xs"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      disabled={processingId === req.id}
                      onClick={() => handleAction(req.id, 'reject')}
                      className="h-9 px-4 rounded-[12px] border border-rose-300 bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100 inline-flex items-center gap-1.5"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              ) : (
                req.reviewNote && (
                  <div className="text-xs text-[#64748b] pt-2 border-t border-black/10">
                    Admin Note ({req.reviewedByName || 'Admin'}): {req.reviewNote}
                  </div>
                )
              )}
            </div>
          ))}
        </div>
      )}
    </AppLayout>
  );
}
