import { useState, useEffect } from 'react';
import api from '../api';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2 } from 'lucide-react';

export default function Departments() {
  const [departments, setDepartments] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const load = () => api.get('/departments').then((r) => setDepartments(r.data.departments)).catch(() => {});

  useEffect(() => { load(); }, []);

  const save = async () => {
    try {
      if (editId) {
        await api.put(`/departments/${editId}`, { name, description });
        toast.success('Department updated');
      } else {
        await api.post('/departments', { name, description });
        toast.success('Department created');
      }
      setShowForm(false); setEditId(null); setName(''); setDescription('');
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed');
    }
  };

  const edit = (dept: any) => { setEditId(dept.id); setName(dept.name); setDescription(dept.description || ''); setShowForm(true); };

  const remove = async (id: number) => {
    if (!confirm('Deactivate this department?')) return;
    await api.delete(`/departments/${id}`);
    toast.success('Department deactivated');
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Departments</h1>
        <button onClick={() => { setShowForm(true); setEditId(null); setName(''); setDescription(''); }}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-1 hover:bg-blue-700">
          <Plus size={16} /> Add Department
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left py-3 px-4">ID</th>
              <th className="text-left py-3 px-4">Name</th>
              <th className="text-left py-3 px-4">Description</th>
              <th className="text-left py-3 px-4">Actions</th>
            </tr>
          </thead>
          <tbody>
            {departments.map((d) => (
              <tr key={d.id} className="border-t">
                <td className="py-3 px-4">{d.id}</td>
                <td className="py-3 px-4 font-medium">{d.name}</td>
                <td className="py-3 px-4">{d.description || '-'}</td>
                <td className="py-3 px-4 flex gap-1">
                  <button onClick={() => edit(d)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"><Edit2 size={16} /></button>
                  <button onClick={() => remove(d.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded"><Trash2 size={16} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">{editId ? 'Edit' : 'Add'} Department</h3>
            <div className="space-y-3">
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Department Name"
                className="w-full border rounded-lg px-3 py-2" />
              <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description"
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
