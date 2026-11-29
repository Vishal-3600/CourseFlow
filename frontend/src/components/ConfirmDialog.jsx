export default function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', confirmTone = 'primary', onConfirm, onCancel, loading = false }) {
  if (!open) return null;

  const btnClass =
    confirmTone === 'danger'
      ? 'inline-flex items-center justify-center px-4 py-2 rounded-[13px] text-sm font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-all'
      : 'forma-btn-primary !py-2 !px-4';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 backdrop-blur-sm p-4">
      <div className="w-full max-w-md glass p-6 bg-white/95">
        <h3 className="text-lg font-bold text-[#182230]">{title}</h3>
        <p className="mt-2 text-sm text-[#64748b] leading-relaxed">{message}</p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="forma-btn !py-2 !px-4"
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
