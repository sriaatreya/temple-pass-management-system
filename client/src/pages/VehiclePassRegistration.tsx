import { useState, useEffect } from 'react';
import api from '../api';
import toast from 'react-hot-toast';

export default function VehiclePassRegistration() {
  const [form, setForm] = useState({ vehicle_number: '', owner_name: '', phone: '', department_id: '', vehicle_type: '', purpose: '' });
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/departments').then((res) => setDepartments(res.data.departments)).catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/vehicle-pass/register', { ...form, department_id: parseInt(form.department_id) });
      toast.success('Vehicle pass registration submitted');
      setForm({ vehicle_number: '', owner_name: '', phone: '', department_id: '', vehicle_type: '', purpose: '' });
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const updateField = (field: string, value: string) => setForm((prev) => ({ ...prev, [field]: value }));

  return (
    <div className="max-w-lg mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Vehicle Pass Registration</h1>
      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Vehicle Number *</label>
          <input type="text" value={form.vehicle_number} onChange={(e) => updateField('vehicle_number', e.target.value)}
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none" required />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Owner Name *</label>
          <input type="text" value={form.owner_name} onChange={(e) => updateField('owner_name', e.target.value)}
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none" required />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Phone *</label>
          <input type="tel" value={form.phone} onChange={(e) => updateField('phone', e.target.value)}
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none" required />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Department *</label>
          <select value={form.department_id} onChange={(e) => updateField('department_id', e.target.value)}
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none" required>
            <option value="">Select Department</option>
            {departments.map((d: any) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Vehicle Type</label>
          <select value={form.vehicle_type} onChange={(e) => updateField('vehicle_type', e.target.value)}
            className="w-full border rounded-lg px-3 py-2 outline-none">
            <option value="">Select Type</option>
            <option value="car">Car</option>
            <option value="bike">Bike</option>
            <option value="bus">Bus</option>
            <option value="van">Van</option>
            <option value="truck">Truck</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Purpose</label>
          <textarea value={form.purpose} onChange={(e) => updateField('purpose', e.target.value)}
            className="w-full border rounded-lg px-3 py-2 outline-none" rows={2} />
        </div>
        <button type="submit" disabled={loading}
          className="w-full bg-green-600 text-white py-2.5 rounded-lg font-medium hover:bg-green-700 disabled:opacity-50">
          {loading ? 'Submitting...' : 'Register Vehicle Pass'}
        </button>
      </form>
    </div>
  );
}
