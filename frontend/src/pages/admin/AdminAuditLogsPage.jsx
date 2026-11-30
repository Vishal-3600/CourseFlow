import { useState, useEffect } from 'react';
import { ShieldCheck, History } from 'lucide-react';
import AppLayout from '../../components/AppLayout';
import api from '../../api/client';

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/admin/audit-logs')
      .then((res) => setLogs(res.data || []))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load audit logs.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppLayout breadcrumb="Audit Logs">
      <div className="mb-6">
        <div className="flex items-center gap-2">
          <h1 className="text-3xl font-extrabold text-[#182230] tracking-[-0.04em]">Platform Audit Logs</h1>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#e8efff] text-[#245bd6] text-[11px] font-semibold">
            <ShieldCheck className="w-3 h-3" />
            Immutable
          </span>
        </div>
        <p className="text-sm text-[#64748b] mt-1">
          Append-only record of user provisioning, role changes, account activations/deactivations, and course moderation.
        </p>
      </div>

      {error && (
        <div className="mb-4 p-3.5 rounded-[14px] bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="glass p-5">
        {loading ? (
          <p className="py-8 text-center text-sm text-[#64748b]">Loading audit logs...</p>
        ) : logs.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#64748b]">No platform audit entries recorded yet.</p>
        ) : (
          <div className="divide-y divide-[#dce2ea]">
            {logs.map((log) => (
              <div key={log.id} className="py-3.5 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#e8efff] text-[#245bd6] flex items-center justify-center shrink-0 mt-0.5">
                    <History className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-[#182230]">
                        {log.action.replaceAll('_', ' ')}
                      </span>
                      <span className="text-xs font-medium text-[#64748b]">
                        by {log.actorName || 'System'} ({log.actorRole || 'SYSTEM'})
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-[#182230]">{log.details}</p>
                  </div>
                </div>
                <span className="text-xs text-[#64748b] shrink-0 tabular-nums">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
