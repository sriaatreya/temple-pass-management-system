import { useState } from 'react';
import api from '../api';
import toast from 'react-hot-toast';

export default function ChildrenTagPrint() {
  const [fromTag, setFromTag] = useState('1');
  const [toTag, setToTag] = useState('100');
  const [tags, setTags] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>(null);

  const loadTags = async () => {
    try {
      const res = await api.get('/children-tags/print-batch', { params: { from_tag: fromTag, to_tag: toTag } });
      setTags(res.data.tags);
      setSettings(res.data.settings);
    } catch {
      toast.error('Failed to load tags');
    }
  };

  const handlePrint = () => window.print();

  return (
    <div>
      <div className="no-print space-y-4 mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Print Children Tags</h1>
        <div className="bg-white rounded-xl shadow-sm border p-4 flex gap-4 items-end flex-wrap">
          <div>
            <label className="block text-xs text-gray-500 mb-1">From Tag</label>
            <input type="number" value={fromTag} onChange={(e) => setFromTag(e.target.value)} className="border rounded px-3 py-2 text-sm w-32" />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">To Tag</label>
            <input type="number" value={toTag} onChange={(e) => setToTag(e.target.value)} className="border rounded px-3 py-2 text-sm w-32" />
          </div>
          <button onClick={loadTags} className="bg-orange-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-orange-700">
            Load Tags
          </button>
          {tags.length > 0 && (
            <button onClick={handlePrint} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">
              Print All Tags
            </button>
          )}
        </div>
      </div>

      {/* Printable Tags Grid */}
      <div className="grid grid-cols-3 gap-2 print:grid-cols-4">
        {tags.map((tag) => (
          <div key={tag.id} className="children-tag border border-gray-300 rounded p-2 flex flex-col items-center justify-center text-center"
            style={{ backgroundColor: settings?.card_bg_color || '#ffffff' }}>
            <div className="text-xs font-bold mb-1" style={{
              backgroundColor: settings?.header_bg_color || '#7c2d12',
              color: settings?.header_text_color || '#ffffff',
              padding: '2px 8px',
              borderRadius: '4px',
              width: '100%',
            }}>
              CHILDREN TAG
            </div>
            <p className="text-lg font-bold">#{tag.tag_number}</p>
            {tag.qr_code_data && <img src={tag.qr_code_data} alt={`Tag ${tag.tag_number}`} className="w-16 h-16" />}
            <div className="text-xs mt-1" style={{
              backgroundColor: settings?.footer_bg_color || '#7c2d12',
              color: settings?.footer_text_color || '#ffffff',
              padding: '2px 8px',
              borderRadius: '4px',
              width: '100%',
            }}>
              Temple Authority
            </div>
          </div>
        ))}
      </div>

      {tags.length === 0 && (
        <div className="text-center py-12 text-gray-500 no-print">
          Enter tag range and click "Load Tags" to preview and print
        </div>
      )}
    </div>
  );
}
