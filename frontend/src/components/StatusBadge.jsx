export default function StatusBadge({ status }) {
  const styles = {
    PUBLISHED: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    COMPLETED: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    NEWLY_ENROLLED: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    DRAFT: 'bg-amber-50 text-amber-600 border-amber-200',
    IN_PROGRESS: 'bg-amber-50 text-amber-600 border-amber-200',
    ALREADY_ENROLLED: 'bg-amber-50 text-amber-600 border-amber-200',
    ARCHIVED: 'bg-slate-100 text-slate-600 border-slate-200',
    NOT_STARTED: 'bg-slate-100 text-slate-600 border-slate-200',
    UNKNOWN_ADDRESS: 'bg-rose-50 text-rose-600 border-rose-200',
    ALERT: 'bg-rose-50 text-rose-600 border-rose-200',
  };

  const labels = {
    PUBLISHED: 'Published',
    COMPLETED: 'Completed',
    NEWLY_ENROLLED: 'Newly Enrolled',
    DRAFT: 'Draft',
    IN_PROGRESS: 'In Progress',
    ALREADY_ENROLLED: 'Already Enrolled',
    ARCHIVED: 'Archived',
    NOT_STARTED: 'Not Started',
    UNKNOWN_ADDRESS: 'Unknown Address',
    ALERT: 'Alert',
  };

  const cls = styles[status] || 'bg-slate-100 text-slate-600 border-slate-200';
  const label = labels[status] || status;

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${cls}`}>
      {label}
    </span>
  );
}
