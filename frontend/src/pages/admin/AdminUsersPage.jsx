import { useState, useEffect, useCallback } from 'react';
import { Search, Plus, Edit, Power, AlertCircle, X } from 'lucide-react';
import AppLayout from '../../components/AppLayout';
import api from '../../api/client';

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Create/Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('INSTRUCTOR');
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (roleFilter !== 'ALL') params.role = roleFilter;
      if (search.trim()) params.search = search.trim();
      const res = await api.get('/admin/users', { params });
      setUsers(res.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, [roleFilter, search]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const openCreateModal = () => {
    setEditingUser(null);
    setName('');
    setEmail('');
    setPassword('');
    setRole('INSTRUCTOR');
    setActive(true);
    setModalOpen(true);
  };

  const openEditModal = (u) => {
    setEditingUser(u);
    setName(u.name);
    setEmail(u.email);
    setPassword('');
    setRole(u.role);
    setActive(u.active);
    setModalOpen(true);
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setFeedback('');
    try {
      if (editingUser) {
        await api.put(`/admin/users/${editingUser.id}`, { name, email, role, active });
        setFeedback(`Updated user ${email}.`);
      } else {
        await api.post('/admin/users', { name, email, password, role });
        setFeedback(`Created ${role} account for ${email}.`);
      }
      setModalOpen(false);
      loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save user.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (u) => {
    setError('');
    setFeedback('');
    try {
      const res = await api.post(`/admin/users/${u.id}/toggle-active`);
      setFeedback(`${res.data.email} is now ${res.data.active ? 'Active' : 'Deactivated'}.`);
      loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update user status.');
    }
  };

  return (
    <AppLayout breadcrumb="User Management">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="text-[11px] font-bold tracking-[1.8px] text-[#245bd6] uppercase mb-1">
            ACCESS &amp; ROLES
          </div>
          <h1 className="text-3xl font-extrabold text-[#182230] tracking-[-0.04em]">User Management</h1>
          <p className="text-sm text-[#64748b] mt-1">
            Create instructors or students, assign roles, edit profiles, and activate or deactivate accounts.
          </p>
        </div>
        <button type="button" onClick={openCreateModal} className="forma-btn-primary self-start">
          <Plus className="w-4 h-4" />
          <span>Add User / Instructor</span>
        </button>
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

      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 mb-5">
        <div className="forma-tabs w-fit max-w-full">
          {[
            { key: 'ALL', label: 'All Users' },
            { key: 'INSTRUCTOR', label: 'Instructors' },
            { key: 'LEARNER', label: 'Students' },
            { key: 'ADMIN', label: 'Admins' },
          ].map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setRoleFilter(t.key)}
              className={`forma-tab ${roleFilter === t.key ? 'active' : ''}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="forma-search md:w-72">
          <Search className="w-4 h-4 text-[#64748b] shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email..."
            className="w-full bg-transparent text-sm outline-none"
          />
        </div>
      </div>

      <div className="glass overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-[#dce2ea] h-10">
                <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">Name</th>
                <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">Email</th>
                <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">Role</th>
                <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">Status</th>
                <th className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#64748b] text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#dce2ea]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-[#64748b]">Loading users...</td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-[#64748b]">No matching users.</td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3 text-sm font-semibold text-[#182230]">{u.name}</td>
                    <td className="px-4 py-3 text-sm text-[#64748b]">{u.email}</td>
                    <td className="px-4 py-3">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#e8efff] text-[#245bd6]">
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          u.active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {u.active ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
                          className="forma-btn !py-1.5 !px-3 text-xs"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(u)}
                          className="forma-btn !py-1.5 !px-3 text-xs"
                        >
                          <Power className="w-3.5 h-3.5" />
                          <span>{u.active ? 'Deactivate' : 'Activate'}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-sm p-4">
          <div className="w-full max-w-md glass p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#182230]">
                {editingUser ? 'Edit User Account' : 'Create User Account'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-200/60">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveUser} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#182230] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-10 px-3 rounded-[12px] border border-[#cbd5e1] bg-[#f7f9fc] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#182230] mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-10 px-3 rounded-[12px] border border-[#cbd5e1] bg-[#f7f9fc] text-sm"
                />
              </div>
              {!editingUser && (
                <div>
                  <label className="block text-xs font-semibold text-[#182230] mb-1">Password (min. 6 chars)</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-10 px-3 rounded-[12px] border border-[#cbd5e1] bg-[#f7f9fc] text-sm"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-[#182230] mb-1">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full h-10 px-3 rounded-[12px] border border-[#cbd5e1] bg-[#f7f9fc] text-sm"
                >
                  <option value="INSTRUCTOR">INSTRUCTOR</option>
                  <option value="LEARNER">LEARNER (Student)</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </div>
              {editingUser && (
                <label className="flex items-center gap-2 text-xs font-semibold text-[#182230]">
                  <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
                  <span>Account Active</span>
                </label>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="forma-btn !py-2 !px-4 text-xs">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="forma-btn-primary !py-2 !px-4 text-xs">
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
