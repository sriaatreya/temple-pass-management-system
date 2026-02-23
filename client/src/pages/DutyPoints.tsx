import { useState, useEffect } from 'react';
import api from '../api';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2 } from 'lucide-react';

export default function DutyPoints() {
  const [points, setPoints] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({ name: '', department_id: '', location: '', description: '' });

  const load = () => {
    api.get('/duty-points').then((r) => setPoints(r.data.duty_points)).catch(() => {});
    api.get('/departments').then((r) => setDepartments(r.data.departments)).catch(() => {});
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    try {
      const data = { ...form, department_id: parseInt(form.department_id) };
      if (editId) {
        await api.put(`/duty-points/${editId}`, data);
        toast.success('Duty point updated');
      } else {
        await api.post('/duty-points', data);
        toast.success('Duty point created');
      }
      setShowForm(false); setEditId(null); setForm({ name: '', department_id: '', location: '', description: '' });
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed');
    }
  };

  const edit = (p: any) => {
    setEditId(p.id);
    setForm({ name: p.name, department_id: String(p.department_id), location: p.location || '', description: p.description || '' });
    setShowForm(true);
  };

  const remove = async (id: number) => {
    if (!confirm('Deactivate this duty point?')) return;
    await api.delete(`/duty-points/${id}`);
    toast.success('Duty point deactivated');
    load();
  };

  const updateField = (field: string, value: string) => setForm((prev) => ({ ...prev, [field]: value }));

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Duty Points</h1>
        <button onClick={() => { setShowForm(true); setEditId(null); setForm({ name: '', department_id: '', location: '', description: '' }); }}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-1 hover:bg-blue-700">
          <Plus size={16} /> Add Duty Point
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left py-3 px-4">Name</th>
              <th className="text-left py-3 px-4">Department</th>
              <th className="text-left py-3 px-4">Location</th>
              <th className="text-left py-3 px-4">Description</th>
              <th className="text-left py-3 px-4">Actions</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.id} className="border-t">
                <td className="py-3 px-4 font-medium">{p.name}</td>
                <td className="py-3 px-4">{p.department_name}</td>
                <td className="py-3 px-4">{p.location || '-'}</td>
                <td className="py-3 px-4">{p.description || '-'}</td>
                <td className="py-3 px-4 flex gap-1">
                  <button onClick={() => edit(p)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"><Edit2 size={16} /></button>
                  <button onClick={() => remove(p.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded"><Trash2 size={16} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">{editId ? 'Edit' : 'Add'} Duty Point</h3>
            <div className="space-y-3">
              <input type="text" value={form.name} onChange={(e) => updateField('name', e.target.value)} placeholder="Duty Point Name"
                className="w-full border rounded-lg px-3 py-2" />
              <select value={form.department_id} onChange={(e) => updateField('department_id', e.target.value)} className="w-full border rounded-lg px-3 py-2">
                <option value="">Select Department</option>
                {departments.map((d: any) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <input type="text" value={form.location} onChange={(e) => updateField('location', e.target.value)} placeholder="Location"
                className="w-full border rounded-lg px-3 py-2" />
              <input type="text" value={form.description} onChange={(e) => updateField('description', e.target.value)} placeholder="Description"
                className="w-full border rounded-lg px-3 py-2" />
            </div>
            <div className="flex gap-2 justify-end mt-4">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-lg text-sm">Cancel</button>
              <button onClick={save} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm">Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
