import { useState, useEffect, useCallback } from 'react';
import { AlertTriangle, CheckCircle2, BellOff } from 'lucide-react';
import AppLayout from '../../components/AppLayout';
import StatusBadge from '../../components/StatusBadge';
import api from '../../api/client';

export default function InactivityAlertsPage() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dismissingId, setDismissingId] = useState(null);

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/alerts/inactive-learners');
      setAlerts(res.data?.alerts || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load inactivity alerts.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  const handleDismiss = async (enrollmentId) => {
    setDismissingId(enrollmentId);
    setError('');
    try {
      await api.post(`/alerts/${enrollmentId}/dismiss`);
      setAlerts((prev) => prev.filter((a) => a.enrollmentId !== enrollmentId));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to dismiss alert.');
    } finally {
      setDismissingId(null);
    }
  };

  return (
    <AppLayout breadcrumb="Inactivity Alerts">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="text-[11px] font-bold tracking-[1.8px] text-[#245bd6] uppercase mb-1">
            RETENTION MONITORING
          </div>
          <h1 className="text-3xl font-extrabold text-[#182230] tracking-[-0.04em]">Inactivity Alerts</h1>
          <p className="text-sm text-[#64748b] mt-1">
            Learners in progress with no recorded activity for strictly more than 14 days.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold tabular-nums self-start">
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>{alerts.length} Active Alerts</span>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3.5 rounded-[14px] bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="glass p-8 text-center text-sm text-[#64748b]">
          Checking learner activity...
        </div>
      ) : alerts.length === 0 ? (
        <div className="glass p-12 text-center">
          <CheckCircle2 className="w-10 h-10 text-[#168447] mx-auto mb-3" />
          <h2 className="text-base font-bold text-[#182230]">All Learners Active</h2>
          <p className="text-sm text-[#64748b] mt-1">
            No learners currently exceed the 14-day inactivity threshold.
          </p>
        </div>
      ) : (
        <div className="glass overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 h-10">
                  <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#4d556b]">Learner</th>
                  <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#4d556b]">Course</th>
                  <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#4d556b]">Last Activity</th>
                  <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#4d556b]">Inactivity</th>
                  <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#4d556b] text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {alerts.map((alert) => (
                  <tr key={alert.enrollmentId} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <p className="text-sm font-semibold text-[#0b1c30]">{alert.learnerName}</p>
                      <p className="text-xs text-[#434655]">{alert.learnerEmail}</p>
                    </td>
                    <td className="px-4 py-3.5 text-sm font-medium text-[#0b1c30]">{alert.courseTitle}</td>
                    <td className="px-4 py-3.5 text-xs text-[#434655] tabular-nums">
                      {new Date(alert.lastActivityAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status="ALERT" />
                      <span className="ml-2 text-xs font-semibold text-rose-600 tabular-nums">
                        {alert.daysInactive} days
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        disabled={dismissingId === alert.enrollmentId}
                        onClick={() => handleDismiss(alert.enrollmentId)}
                        className="h-8 px-3 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0b1c30] inline-flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <BellOff className="w-3.5 h-3.5" />
                        <span>{dismissingId === alert.enrollmentId ? 'Dismissing...' : 'Dismiss'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
