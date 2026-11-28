export default function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', confirmTone = 'primary', onConfirm, onCancel, loading = false }) {
  if (!open) return null;

  const btnClass =
    confirmTone === 'danger'
      ? 'bg-red-600 hover:bg-red-700 text-white'
      : 'bg-[#2563eb] hover:bg-[#1d4ed8] text-white';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="w-full max-w-md rounded-xl bg-white border border-slate-200 shadow-2xl p-6">
        <h3 className="text-lg font-semibold text-[#0b1c30]">{title}</h3>
        <p className="mt-2 text-sm text-[#434655] leading-relaxed">{message}</p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="h-9 px-4 rounded-md border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`h-9 px-4 rounded-md text-sm font-semibold transition-colors disabled:opacity-60 ${btnClass}`}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
