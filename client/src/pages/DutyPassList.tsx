import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Printer, CheckCircle, MapPin, Send, Eye } from 'lucide-react';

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
  const [detailModal, setDetailModal] = useState<any>(null);

  const loadData = () => {
    const params: any = {};
    if (statusFilter) params.status = statusFilter;
    api.get('/duty-pass', { params }).then((res) => setRegistrations(res.data.registrations)).catch(() => {});
    api.get('/duty-points').then((res) => setDutyPoints(res.data.duty_points)).catch(() => {});
  };

  useEffect(() => { loadData(); }, [statusFilter]);

  /* ---- Assign Duty Point ---- */
  const assignDutyPoint = async () => {
    if (!assignModal || !selectedDutyPoint) return;
    try {
      await api.put(`/duty-pass/${assignModal.id}/assign`, { duty_point_id: parseInt(selectedDutyPoint) });
      toast.success('Duty point assigned. Pass sent to user for printing.');
      setAssignModal(null);
      setSelectedDutyPoint('');
      loadData();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to assign');
    }
  };

  /* ---- Issue Pass ---- */
  const issuePass = async (id: number) => {
    try {
      await api.put(`/duty-pass/${id}/issue`);
      toast.success('Pass issued. User can now print.');
      loadData();
    } catch {
      toast.error('Failed to issue');
    }
  };

  /* ---- View Detail ---- */
  const viewDetail = async (id: number) => {
    try {
      const res = await api.get(`/duty-pass/${id}`);
      setDetailModal({ ...res.data.registration, photo_url: res.data.photo_url });
    } catch {
      toast.error('Failed to load details');
    }
  };

  /* ---- Status Badge ---- */
  const statusBadge = (status: string) => {
    const config: Record<string, { color: string; label: string }> = {
      pending: { color: 'bg-yellow-100 text-yellow-800', label: 'Pending' },
      approved: { color: 'bg-blue-100 text-blue-800', label: 'Duty Point Allotted' },
      issued: { color: 'bg-green-100 text-green-800', label: 'Issued - Ready to Print' },
      printed: { color: 'bg-gray-100 text-gray-800', label: 'Printed' },
    };
    const c = config[status] || { color: 'bg-gray-100 text-gray-800', label: status };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${c.color}`}>
        {c.label}
      </span>
    );
  };

  /* ---- Workflow Description ---- */
  const getActionLabel = (status: string): string => {
    switch (status) {
      case 'pending': return 'Assign Duty Point';
      case 'approved': return 'Issue Pass';
      case 'issued': return 'Print Pass';
      case 'printed': return 'Completed';
      default: return '';
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex justify-between items-center flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Duty Pass Registrations</h1>
          <p className="text-sm text-gray-500 mt-1">
            Workflow: Register &rarr; Assign Duty Point &rarr; Issue Pass &rarr; User Prints
          </p>
        </div>
        <div className="flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm"
          >
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Duty Point Allotted</option>
            <option value="issued">Issued</option>
            <option value="printed">Printed</option>
          </select>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total', count: registrations.length, color: 'bg-blue-50 text-blue-700' },
          { label: 'Pending', count: registrations.filter(r => r.status === 'pending').length, color: 'bg-yellow-50 text-yellow-700' },
          { label: 'Duty Point Allotted', count: registrations.filter(r => r.status === 'approved').length, color: 'bg-indigo-50 text-indigo-700' },
          { label: 'Issued / Printed', count: registrations.filter(r => r.status === 'issued' || r.status === 'printed').length, color: 'bg-green-50 text-green-700' },
        ].map((s) => (
          <div key={s.label} className={`rounded-lg p-3 ${s.color}`}>
            <p className="text-2xl font-bold">{s.count}</p>
            <p className="text-xs">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left py-3 px-4">Photo</th>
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
                {/* Photo thumbnail */}
                <td className="py-2 px-4">
                  {reg.photo_url ? (
                    <img src={reg.photo_url} alt={reg.name} className="w-10 h-10 rounded-full object-cover border" />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-400 text-xs">
                      N/A
                    </div>
                  )}
                </td>
                <td className="py-3 px-4 font-mono text-xs">{reg.transaction_id}</td>
                <td className="py-3 px-4 font-medium">{reg.name}</td>
                <td className="py-3 px-4">{reg.phone}</td>
                <td className="py-3 px-4">{reg.department_name}</td>
                <td className="py-3 px-4">{reg.duty_point_name || <span className="text-gray-400 italic">Not assigned</span>}</td>
                <td className="py-3 px-4">{statusBadge(reg.status)}</td>
                <td className="py-3 px-4 text-xs">{new Date(reg.created_at).toLocaleDateString()}</td>
                <td className="py-3 px-4">
                  <div className="flex gap-1 flex-wrap">
                    {/* View details */}
                    <button
                      onClick={() => viewDetail(reg.id)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-xs text-gray-600 bg-gray-100 hover:bg-gray-200 rounded"
                      title="View Details"
                    >
                      <Eye size={14} /> View
                    </button>

                    {/* STEP 1: Assign Duty Point (admin/super_admin, pending only) */}
                    {isAdmin && reg.status === 'pending' && (
                      <button
                        onClick={() => setAssignModal({ id: reg.id, name: reg.name })}
                        className="inline-flex items-center gap-1 px-2 py-1 text-xs text-white bg-blue-600 hover:bg-blue-700 rounded"
                        title="Assign Duty Point"
                      >
                        <MapPin size={14} /> Allot Duty Point
                      </button>
                    )}

                    {/* STEP 2: Issue Pass (admin/super_admin, after duty point assigned) */}
                    {isAdmin && reg.status === 'approved' && (
                      <button
                        onClick={() => issuePass(reg.id)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-xs text-white bg-green-600 hover:bg-green-700 rounded"
                        title="Issue Pass - Send to user for printing"
                      >
                        <Send size={14} /> Issue Pass
                      </button>
                    )}

                    {/* STEP 3: Print Pass (user prints after admin issues) */}
                    {reg.status === 'issued' && (
                      <Link
                        to={`/duty-pass/${reg.id}/print`}
                        className="inline-flex items-center gap-1 px-2 py-1 text-xs text-white bg-purple-600 hover:bg-purple-700 rounded"
                        title="Print Duty Pass Card (4x6)"
                      >
                        <Printer size={14} /> Print Pass
                      </Link>
                    )}

                    {/* Already printed - reprint option */}
                    {reg.status === 'printed' && (
                      <Link
                        to={`/duty-pass/${reg.id}/print`}
                        className="inline-flex items-center gap-1 px-2 py-1 text-xs text-gray-600 bg-gray-100 hover:bg-gray-200 rounded"
                        title="Reprint Pass"
                      >
                        <Printer size={14} /> Reprint
                      </Link>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {registrations.length === 0 && (
              <tr>
                <td colSpan={9} className="py-8 text-center text-gray-500">No registrations found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* ---- Assign Duty Point Modal ---- */}
      {assignModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-2xl">
            <h3 className="text-lg font-semibold mb-2">Allot Duty Point</h3>
            <p className="text-sm text-gray-600 mb-4">
              Assigning duty point for: <strong>{assignModal.name}</strong>
            </p>
            <p className="text-xs text-gray-500 mb-3">
              After assignment, admin can issue the pass and user will be able to print it.
            </p>
            <select
              value={selectedDutyPoint}
              onChange={(e) => setSelectedDutyPoint(e.target.value)}
              className="w-full border rounded-lg px-3 py-2.5 mb-4 text-sm"
            >
              <option value="">Select Duty Point</option>
              {dutyPoints.map((dp) => (
                <option key={dp.id} value={dp.id}>{dp.name} ({dp.department_name})</option>
              ))}
            </select>
            <div className="flex gap-2 justify-end">
              <button onClick={() => { setAssignModal(null); setSelectedDutyPoint(''); }}
                className="px-4 py-2 border rounded-lg text-sm hover:bg-gray-50">
                Cancel
              </button>
              <button onClick={assignDutyPoint} disabled={!selectedDutyPoint}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50">
                Assign Duty Point
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---- Detail View Modal ---- */}
      {detailModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">Registration Details</h3>
            <div className="flex gap-4 mb-4">
              {detailModal.photo_url ? (
                <img src={detailModal.photo_url} alt={detailModal.name} className="w-24 h-28 object-cover rounded-lg border" />
              ) : (
                <div className="w-24 h-28 bg-gray-200 rounded-lg flex items-center justify-center text-gray-400">No Photo</div>
              )}
              <div>
                <p className="text-xl font-bold">{detailModal.name}</p>
                <p className="text-sm text-gray-500">{detailModal.designation || 'No designation'}</p>
                <p className="text-sm mt-1">{detailModal.phone}</p>
                <div className="mt-2">{statusBadge(detailModal.status)}</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm border-t pt-4">
              <div>
                <p className="text-gray-500">Transaction ID</p>
                <p className="font-mono font-bold">{detailModal.transaction_id}</p>
              </div>
              <div>
                <p className="text-gray-500">Department</p>
                <p className="font-medium">{detailModal.department_name}</p>
              </div>
              <div>
                <p className="text-gray-500">Duty Point</p>
                <p className="font-medium">{detailModal.duty_point_name || 'Not assigned'}</p>
              </div>
              <div>
                <p className="text-gray-500">Registered</p>
                <p className="font-medium">{new Date(detailModal.created_at).toLocaleString()}</p>
              </div>
            </div>
            {detailModal.qr_code_data && (
              <div className="flex justify-center mt-4">
                <img src={detailModal.qr_code_data} alt="QR Code" className="w-32 h-32" />
              </div>
            )}
            <div className="flex justify-end mt-4">
              <button onClick={() => setDetailModal(null)} className="px-4 py-2 border rounded-lg text-sm hover:bg-gray-50">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
