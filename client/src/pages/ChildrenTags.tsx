import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Plus, Printer, Search } from 'lucide-react';

export default function ChildrenTags() {
  const { isAdmin } = useAuth();
  const [tags, setTags] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 50, total: 0, pages: 0 });
  const [statusFilter, setStatusFilter] = useState('');
  const [fromTag, setFromTag] = useState('');
  const [toTag, setToTag] = useState('');
  const [genFrom, setGenFrom] = useState('1');
  const [genTo, setGenTo] = useState('100');
  const [showGenerate, setShowGenerate] = useState(false);

  const loadTags = (page = 1) => {
    const params: any = { page, limit: pagination.limit };
    if (statusFilter) params.status = statusFilter;
    if (fromTag) params.from_tag = fromTag;
    if (toTag) params.to_tag = toTag;
    api.get('/children-tags', { params }).then((res) => {
      setTags(res.data.tags);
      setPagination(res.data.pagination);
    }).catch(() => {});
  };

  useEffect(() => { loadTags(); }, [statusFilter]);

  const generateTags = async () => {
    try {
      const res = await api.post('/children-tags/generate', { from_number: parseInt(genFrom), to_number: parseInt(genTo) });
      toast.success(res.data.message);
      setShowGenerate(false);
      loadTags();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Generation failed');
    }
  };

  const statusBadge = (status: string) => {
    const colors: Record<string, string> = {
      unassigned: 'bg-gray-100 text-gray-800',
      assigned: 'bg-blue-100 text-blue-800',
      verified: 'bg-green-100 text-green-800',
    };
    return <span className={`px-2 py-1 rounded-full text-xs font-medium ${colors[status] || 'bg-gray-100'}`}>{status}</span>;
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Children Tags</h1>
        <div className="flex gap-2">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="border rounded-lg px-3 py-2 text-sm">
            <option value="">All Status</option>
            <option value="unassigned">Unassigned</option>
            <option value="assigned">Assigned</option>
            <option value="verified">Verified</option>
          </select>
          <Link to="/children-tags/scan" className="bg-purple-600 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-1 hover:bg-purple-700">
            <Search size={16} /> Scan/Assign
          </Link>
          <Link to="/children-tags/print" className="bg-orange-600 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-1 hover:bg-orange-700">
            <Printer size={16} /> Print Tags
          </Link>
          {isAdmin && (
            <button onClick={() => setShowGenerate(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-1 hover:bg-blue-700">
              <Plus size={16} /> Generate Tags
            </button>
          )}
        </div>
      </div>

      {/* Search by tag range */}
      <div className="bg-white rounded-xl shadow-sm border p-4 flex gap-4 items-end flex-wrap">
        <div>
          <label className="block text-xs text-gray-500 mb-1">From Tag</label>
          <input type="number" value={fromTag} onChange={(e) => setFromTag(e.target.value)} className="border rounded px-3 py-1.5 text-sm w-32" />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">To Tag</label>
          <input type="number" value={toTag} onChange={(e) => setToTag(e.target.value)} className="border rounded px-3 py-1.5 text-sm w-32" />
        </div>
        <button onClick={() => loadTags()} className="bg-gray-800 text-white px-4 py-1.5 rounded text-sm hover:bg-gray-900">Search</button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left py-3 px-4">Tag #</th>
              <th className="text-left py-3 px-4">Child Name</th>
              <th className="text-left py-3 px-4">Father Name</th>
              <th className="text-left py-3 px-4">Mobile</th>
              <th className="text-left py-3 px-4">State</th>
              <th className="text-left py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody>
            {tags.map((tag) => (
              <tr key={tag.id} className="border-t hover:bg-gray-50">
                <td className="py-3 px-4 font-bold">{tag.tag_number}</td>
                <td className="py-3 px-4">{tag.child_name || '-'}</td>
                <td className="py-3 px-4">{tag.father_name || '-'}</td>
                <td className="py-3 px-4">{tag.mobile_number || '-'}</td>
                <td className="py-3 px-4">{tag.state || '-'}</td>
                <td className="py-3 px-4">{statusBadge(tag.status)}</td>
              </tr>
            ))}
            {tags.length === 0 && (
              <tr><td colSpan={6} className="py-8 text-center text-gray-500">No tags found. Generate tags first.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex justify-center gap-2">
          {Array.from({ length: Math.min(pagination.pages, 10) }, (_, i) => i + 1).map((p) => (
            <button key={p} onClick={() => loadTags(p)}
              className={`px-3 py-1 rounded text-sm ${p === pagination.page ? 'bg-blue-600 text-white' : 'border hover:bg-gray-50'}`}>
              {p}
            </button>
          ))}
        </div>
      )}

      {/* Generate Tags Modal */}
      {showGenerate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-sm">
            <h3 className="text-lg font-semibold mb-4">Generate Children Tags</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm text-gray-600 mb-1">From Number</label>
                <input type="number" value={genFrom} onChange={(e) => setGenFrom(e.target.value)} className="w-full border rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">To Number</label>
                <input type="number" value={genTo} onChange={(e) => setGenTo(e.target.value)} className="w-full border rounded-lg px-3 py-2" />
              </div>
              <p className="text-xs text-gray-500">Max 5000 tags per batch</p>
            </div>
            <div className="flex gap-2 justify-end mt-4">
              <button onClick={() => setShowGenerate(false)} className="px-4 py-2 border rounded-lg text-sm">Cancel</button>
              <button onClick={generateTags} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">Generate</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
