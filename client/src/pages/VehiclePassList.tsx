import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Printer, CheckCircle, Plus } from 'lucide-react';

export default function VehiclePassList() {
  const { isAdmin } = useAuth();
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('');

  const loadData = () => {
    const params: any = {};
    if (statusFilter) params.status = statusFilter;
    api.get('/vehicle-pass', { params }).then((res) => setRegistrations(res.data.registrations)).catch(() => {});
  };

  useEffect(() => { loadData(); }, [statusFilter]);

  const approve = async (id: number) => {
    try {
      await api.put(`/vehicle-pass/${id}/approve`);
      toast.success('Vehicle pass approved');
      loadData();
    } catch { toast.error('Failed to approve'); }
  };

  const statusBadge = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-blue-100 text-blue-800',
      issued: 'bg-green-100 text-green-800',
      printed: 'bg-gray-100 text-gray-800',
    };
    return <span className={`px-2 py-1 rounded-full text-xs font-medium ${colors[status] || 'bg-gray-100'}`}>{status}</span>;
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Vehicle Pass</h1>
        <div className="flex gap-2">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm">
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="printed">Printed</option>
          </select>
          <Link to="/vehicle-pass/register" className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-1 hover:bg-green-700">
            <Plus size={16} /> New Registration
          </Link>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left py-3 px-4">Transaction ID</th>
              <th className="text-left py-3 px-4">Vehicle No.</th>
              <th className="text-left py-3 px-4">Owner</th>
              <th className="text-left py-3 px-4">Department</th>
              <th className="text-left py-3 px-4">Type</th>
              <th className="text-left py-3 px-4">Status</th>
              <th className="text-left py-3 px-4">Actions</th>
            </tr>
          </thead>
          <tbody>
            {registrations.map((reg) => (
              <tr key={reg.id} className="border-t hover:bg-gray-50">
                <td className="py-3 px-4 font-mono text-xs">{reg.transaction_id}</td>
                <td className="py-3 px-4 font-bold">{reg.vehicle_number}</td>
                <td className="py-3 px-4">{reg.owner_name}</td>
                <td className="py-3 px-4">{reg.department_name}</td>
                <td className="py-3 px-4">{reg.vehicle_type || '-'}</td>
                <td className="py-3 px-4">{statusBadge(reg.status)}</td>
                <td className="py-3 px-4">
                  <div className="flex gap-1">
                    {isAdmin && reg.status === 'pending' && (
                      <button onClick={() => approve(reg.id)} className="p-1.5 text-green-600 hover:bg-green-50 rounded" title="Approve">
                        <CheckCircle size={16} />
                      </button>
                    )}
                    {reg.status === 'approved' && (
                      <Link to={`/vehicle-pass/${reg.id}/print`} className="p-1.5 text-purple-600 hover:bg-purple-50 rounded" title="Print">
                        <Printer size={16} />
                      </Link>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {registrations.length === 0 && (
              <tr><td colSpan={7} className="py-8 text-center text-gray-500">No vehicle passes found</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
