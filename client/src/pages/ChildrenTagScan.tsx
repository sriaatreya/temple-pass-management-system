import { useState } from 'react';
import api from '../api';
import toast from 'react-hot-toast';

export default function ChildrenTagScan() {
  const [tagNumber, setTagNumber] = useState('');
  const [tagData, setTagData] = useState<any>(null);
  const [mode, setMode] = useState<'scan' | 'assign' | 'verify'>('scan');
  const [form, setForm] = useState({ child_name: '', father_name: '', mobile_number: '', state: '' });

  const scanTag = async () => {
    if (!tagNumber) return;
    try {
      const res = await api.get(`/children-tags/${tagNumber}/scan`);
      setTagData(res.data.tag);
      if (res.data.tag.status === 'unassigned') {
        setMode('assign');
      } else {
        setMode('verify');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Tag not found');
      setTagData(null);
    }
  };

  const assignTag = async () => {
    try {
      await api.post(`/children-tags/${tagNumber}/assign`, form);
      toast.success('Tag assigned successfully');
      setTagData(null);
      setTagNumber('');
      setForm({ child_name: '', father_name: '', mobile_number: '', state: '' });
      setMode('scan');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Assignment failed');
    }
  };

  const verifyTag = async () => {
    try {
      await api.post(`/children-tags/${tagNumber}/verify`);
      toast.success('Tag verified successfully');
      setTagData(null);
      setTagNumber('');
      setMode('scan');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Verification failed');
    }
  };

  const updateField = (field: string, value: string) => setForm((prev) => ({ ...prev, [field]: value }));

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Children Tag Scanner</h1>

      {/* Scan Input */}
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Enter Tag Number or Scan QR Code</label>
        <div className="flex gap-2">
          <input
            type="number"
            value={tagNumber}
            onChange={(e) => setTagNumber(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && scanTag()}
            className="flex-1 border rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-purple-500 outline-none text-lg"
            placeholder="Tag number..."
            autoFocus
          />
          <button onClick={scanTag} className="bg-purple-600 text-white px-6 py-2.5 rounded-lg hover:bg-purple-700">
            Scan
          </button>
        </div>
      </div>

      {/* Tag Data Display */}
      {tagData && tagData.status !== 'unassigned' && (
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h2 className="text-lg font-semibold mb-4">Tag #{tagData.tag_number} - Data</h2>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-gray-500">Child Name</p>
              <p className="font-medium">{tagData.child_name || '-'}</p>
            </div>
            <div>
              <p className="text-gray-500">Father Name</p>
              <p className="font-medium">{tagData.father_name || '-'}</p>
            </div>
            <div>
              <p className="text-gray-500">Mobile</p>
              <p className="font-medium">{tagData.mobile_number || '-'}</p>
            </div>
            <div>
              <p className="text-gray-500">State</p>
              <p className="font-medium">{tagData.state || '-'}</p>
            </div>
            <div>
              <p className="text-gray-500">Status</p>
              <p className="font-medium capitalize">{tagData.status}</p>
            </div>
          </div>
          {tagData.status === 'assigned' && (
            <button onClick={verifyTag} className="mt-4 w-full bg-green-600 text-white py-2.5 rounded-lg hover:bg-green-700 font-medium">
              Verify Tag
            </button>
          )}
        </div>
      )}

      {/* Assign Form */}
      {mode === 'assign' && tagData && tagData.status === 'unassigned' && (
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h2 className="text-lg font-semibold mb-4">Assign Tag #{tagData.tag_number}</h2>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Child Name *</label>
              <input type="text" value={form.child_name} onChange={(e) => updateField('child_name', e.target.value)}
                className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-purple-500 outline-none" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Father Name *</label>
              <input type="text" value={form.father_name} onChange={(e) => updateField('father_name', e.target.value)}
                className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-purple-500 outline-none" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mobile Number *</label>
              <input type="tel" value={form.mobile_number} onChange={(e) => updateField('mobile_number', e.target.value)}
                className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-purple-500 outline-none" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
              <input type="text" value={form.state} onChange={(e) => updateField('state', e.target.value)}
                className="w-full border rounded-lg px-3 py-2 outline-none" />
            </div>
            <button onClick={assignTag} className="w-full bg-purple-600 text-white py-2.5 rounded-lg hover:bg-purple-700 font-medium">
              Submit & Assign Tag
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
