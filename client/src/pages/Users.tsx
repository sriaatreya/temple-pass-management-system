import { useState, useEffect } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Plus, Edit2 } from 'lucide-react';

export default function Users() {
  const { isSuperAdmin } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ phone: '', password: '', name: '', role: 'user' });

  const load = () => api.get('/auth/users').then((r) => setUsers(r.data.users)).catch(() => {});

  useEffect(() => { load(); }, []);

  const save = async () => {
    try {
      await api.post('/auth/users', form);
      toast.success('User created');
      setShowForm(false);
      setForm({ phone: '', password: '', name: '', role: 'user' });
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed');
    }
  };

  const updateField = (field: string, value: string) => setForm((prev) => ({ ...prev, [field]: value }));

  const roleBadge = (role: string) => {
    const colors: Record<string, string> = {
      super_admin: 'bg-red-100 text-red-800',
      admin: 'bg-blue-100 text-blue-800',
      user: 'bg-gray-100 text-gray-800',
    };
    return <span className={`px-2 py-1 rounded-full text-xs font-medium ${colors[role] || 'bg-gray-100'}`}>{role}</span>;
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Users</h1>
        <button onClick={() => setShowForm(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-1 hover:bg-blue-700">
          <Plus size={16} /> Add User
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left py-3 px-4">Name</th>
              <th className="text-left py-3 px-4">Phone</th>
              <th className="text-left py-3 px-4">Role</th>
              <th className="text-left py-3 px-4">Active</th>
              <th className="text-left py-3 px-4">Created</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t">
                <td className="py-3 px-4 font-medium">{u.name}</td>
                <td className="py-3 px-4">{u.phone}</td>
                <td className="py-3 px-4">{roleBadge(u.role)}</td>
                <td className="py-3 px-4">{u.is_active ? 'Yes' : 'No'}</td>
                <td className="py-3 px-4 text-xs">{new Date(u.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Add User</h3>
            <div className="space-y-3">
              <input type="text" value={form.name} onChange={(e) => updateField('name', e.target.value)} placeholder="Full Name"
                className="w-full border rounded-lg px-3 py-2" />
              <input type="tel" value={form.phone} onChange={(e) => updateField('phone', e.target.value)} placeholder="Phone Number"
                className="w-full border rounded-lg px-3 py-2" />
              <input type="password" value={form.password} onChange={(e) => updateField('password', e.target.value)} placeholder="Password"
                className="w-full border rounded-lg px-3 py-2" />
              <select value={form.role} onChange={(e) => updateField('role', e.target.value)} className="w-full border rounded-lg px-3 py-2">
                <option value="user">User</option>
                {isSuperAdmin && <option value="admin">Admin</option>}
              </select>
            </div>
            <div className="flex gap-2 justify-end mt-4">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-lg text-sm">Cancel</button>
              <button onClick={save} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm">Create User</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
