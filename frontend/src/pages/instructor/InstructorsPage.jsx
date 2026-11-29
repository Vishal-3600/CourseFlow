import { useState, useEffect } from 'react';
import { UserCheck, Plus, AlertCircle, Shield } from 'lucide-react';
import AppLayout from '../../components/AppLayout';
import api from '../../api/client';

export default function InstructorsPage() {
  const [instructors, setInstructors] = useState([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadInstructors = () => {
    setLoading(true);
    api.get('/instructors')
      .then((res) => setInstructors(res.data || []))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load instructors.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadInstructors();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    setSubmitting(true);
    try {
      const res = await api.post('/instructors', { name, email, password });
      setFeedback(`Instructor "${res.data.name}" (${res.data.email}) created successfully.`);
      setName('');
      setEmail('');
      setPassword('');
      loadInstructors();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add instructor.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout breadcrumb="Instructors">
      <div className="mb-6">
        <div className="text-[11px] font-bold tracking-[1.8px] text-[#245bd6] uppercase mb-1">
          TEAM ACCESS
        </div>
        <h1 className="text-3xl font-extrabold text-[#182230] tracking-[-0.04em]">Instructors</h1>
        <p className="text-sm text-[#64748b] mt-1">
          Provision additional instructor accounts so multiple teachers can author and manage their own courses.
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Add Instructor Form */}
        <div className="lg:col-span-5 glass p-6 h-fit">
          <div className="flex items-center gap-2 mb-4">
            <Shield className="w-4 h-4 text-[#004ac6]" />
            <h2 className="text-base font-semibold text-[#0b1c30]">Add New Instructor</h2>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#0b1c30] mb-1.5" htmlFor="inst-name">
                Full Name
              </label>
              <input
                id="inst-name"
                type="text"
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Dr. Sarah Lee"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm text-[#0b1c30] focus:border-[#2563eb] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0b1c30] mb-1.5" htmlFor="inst-email">
                Work Email
              </label>
              <input
                id="inst-email"
                type="email"
                required
                maxLength={190}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="sarah@company.com"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm text-[#0b1c30] focus:border-[#2563eb] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0b1c30] mb-1.5" htmlFor="inst-pw">
                Temporary Password (min. 6 characters)
              </label>
              <input
                id="inst-pw"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm text-[#0b1c30] focus:border-[#2563eb] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="h-9 px-4 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              <span>{submitting ? 'Creating...' : 'Add Instructor'}</span>
            </button>
          </form>
        </div>

        {/* Existing Instructors List */}
        <div className="lg:col-span-7 glass overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#004ac6]" />
              <h2 className="text-base font-semibold text-[#0b1c30]">Active Instructors</h2>
            </div>
            <span className="text-xs text-[#434655] tabular-nums">{instructors.length} total</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 h-10">
                  <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#4d556b]">Name</th>
                  <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#4d556b]">Email</th>
                  <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#4d556b]">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={3} className="px-4 py-8 text-center text-sm text-[#434655]">Loading...</td>
                  </tr>
                ) : instructors.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-4 py-8 text-center text-sm text-[#434655]">No instructors found.</td>
                  </tr>
                ) : (
                  instructors.map((inst) => (
                    <tr key={inst.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 text-sm font-semibold text-[#0b1c30]">{inst.name}</td>
                      <td className="px-4 py-3 text-sm text-[#434655]">{inst.email}</td>
                      <td className="px-4 py-3 text-xs text-[#737686] tabular-nums">
                        {inst.createdAt ? new Date(inst.createdAt).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
