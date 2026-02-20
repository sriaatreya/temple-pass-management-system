import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Printer, CheckCircle, MapPin } from 'lucide-react';

interface DutyPoint {
  id: number;
  name: string;
  department_name: string;
}

export default function DutyPassList() {
  const { isAdmin } = useAuth();
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [dutyPoints, setDutyPoints] = useState<DutyPoint[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [assignModal, setAssignModal] = useState<{ id: number; name: string } | null>(null);
  const [selectedDutyPoint, setSelectedDutyPoint] = useState('');

  const loadData = () => {
    const params: any = {};
    if (statusFilter) params.status = statusFilter;
    api.get('/duty-pass', { params }).then((res) => setRegistrations(res.data.registrations)).catch(() => {});
    api.get('/duty-points').then((res) => setDutyPoints(res.data.duty_points)).catch(() => {});
  };

  useEffect(() => { loadData(); }, [statusFilter]);

  const assignDutyPoint = async () => {
    if (!assignModal || !selectedDutyPoint) return;
    try {
      await api.put(`/duty-pass/${assignModal.id}/assign`, { duty_point_id: parseInt(selectedDutyPoint) });
      toast.success('Duty point assigned successfully');
      setAssignModal(null);
      setSelectedDutyPoint('');
      loadData();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to assign');
    }
  };

  const markIssued = async (id: number) => {
    try {
      await api.put(`/duty-pass/${id}/issue`);
      toast.success('Marked as issued');
      loadData();
    } catch {
      toast.error('Failed to update');
    }
  };

  const statusBadge = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-blue-100 text-blue-800',
      issued: 'bg-green-100 text-green-800',
      printed: 'bg-gray-100 text-gray-800',
    };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${colors[status] || 'bg-gray-100'}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Duty Pass Registrations</h1>
        <div className="flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm"
          >
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="issued">Issued</option>
            <option value="printed">Printed</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left py-3 px-4">Transaction ID</th>
              <th className="text-left py-3 px-4">Name</th>
              <th className="text-left py-3 px-4">Phone</th>
              <th className="text-left py-3 px-4">Department</th>
              <th className="text-left py-3 px-4">Duty Point</th>
              <th className="text-left py-3 px-4">Status</th>
              <th className="text-left py-3 px-4">Date</th>
              <th className="text-left py-3 px-4">Actions</th>
            </tr>
          </thead>
          <tbody>
            {registrations.map((reg) => (
              <tr key={reg.id} className="border-t hover:bg-gray-50">
                <td className="py-3 px-4 font-mono text-xs">{reg.transaction_id}</td>
                <td className="py-3 px-4 font-medium">{reg.name}</td>
                <td className="py-3 px-4">{reg.phone}</td>
                <td className="py-3 px-4">{reg.department_name}</td>
                <td className="py-3 px-4">{reg.duty_point_name || '-'}</td>
                <td className="py-3 px-4">{statusBadge(reg.status)}</td>
                <td className="py-3 px-4 text-xs">{new Date(reg.created_at).toLocaleDateString()}</td>
                <td className="py-3 px-4">
                  <div className="flex gap-1">
                    {isAdmin && reg.status === 'pending' && (
                      <button
                        onClick={() => setAssignModal({ id: reg.id, name: reg.name })}
                        className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"
                        title="Assign Duty Point"
                      >
                        <MapPin size={16} />
                      </button>
                    )}
                    {isAdmin && reg.status === 'approved' && (
                      <button
                        onClick={() => markIssued(reg.id)}
                        className="p-1.5 text-green-600 hover:bg-green-50 rounded"
                        title="Mark Issued"
                      >
                        <CheckCircle size={16} />
                      </button>
                    )}
                    {(reg.status === 'approved' || reg.status === 'issued') && (
                      <Link
                        to={`/duty-pass/${reg.id}/print`}
                        className="p-1.5 text-purple-600 hover:bg-purple-50 rounded"
                        title="Print Pass"
                      >
                        <Printer size={16} />
                      </Link>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {registrations.length === 0 && (
              <tr>
                <td colSpan={8} className="py-8 text-center text-gray-500">No registrations found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Assign Duty Point Modal */}
      {assignModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Assign Duty Point</h3>
            <p className="text-sm text-gray-600 mb-4">Assigning duty point for: <strong>{assignModal.name}</strong></p>
            <select
              value={selectedDutyPoint}
              onChange={(e) => setSelectedDutyPoint(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 mb-4"
            >
              <option value="">Select Duty Point</option>
              {dutyPoints.map((dp) => (
                <option key={dp.id} value={dp.id}>{dp.name} ({dp.department_name})</option>
              ))}
            </select>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setAssignModal(null)} className="px-4 py-2 border rounded-lg text-sm">Cancel</button>
              <button onClick={assignDutyPoint} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
                Assign
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
