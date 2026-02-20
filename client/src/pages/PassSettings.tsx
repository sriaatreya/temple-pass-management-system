import { useState, useEffect } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Upload } from 'lucide-react';

interface PassSetting {
  id: number;
  setting_type: string;
  header_image_path: string | null;
  footer_image_path: string | null;
  signature_image_path: string | null;
  header_bg_color: string;
  footer_bg_color: string;
  header_text_color: string;
  footer_text_color: string;
  card_bg_color: string;
  card_text_color: string;
}

export default function PassSettings() {
  const { isSuperAdmin } = useAuth();
  const [settings, setSettings] = useState<PassSetting[]>([]);
  const [activeTab, setActiveTab] = useState('duty_pass');

  const load = () => api.get('/pass-settings').then((r) => setSettings(r.data.settings)).catch(() => {});

  useEffect(() => { load(); }, []);

  const current = settings.find((s) => s.setting_type === activeTab);

  const updateColor = async (field: string, value: string) => {
    if (!isSuperAdmin) { toast.error('Super admin access required'); return; }
    try {
      await api.put(`/pass-settings/${activeTab}`, { [field]: value });
      load();
    } catch { toast.error('Failed to update'); }
  };

  const uploadImage = async (type: 'header-image' | 'footer-image' | 'signature-image', file: File) => {
    if (!isSuperAdmin) { toast.error('Super admin access required'); return; }
    const formData = new FormData();
    formData.append('image', file);
    try {
      await api.post(`/pass-settings/${activeTab}/${type}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Image uploaded');
      load();
    } catch { toast.error('Upload failed'); }
  };

  const tabs = [
    { id: 'duty_pass', label: 'Duty Pass' },
    { id: 'vehicle_pass', label: 'Vehicle Pass' },
    { id: 'children_tag', label: 'Children Tag' },
  ];

  if (!isSuperAdmin) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Only Super Admin can edit pass settings</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Pass Settings</h1>
      <p className="text-sm text-gray-500">Customize header, footer, colors, and signature images for each pass type. Super admin only.</p>

      {/* Tabs */}
      <div className="flex gap-2">
        {tabs.map((tab) => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${activeTab === tab.id ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
            {tab.label}
          </button>
        ))}
      </div>

      {current && (
        <div className="bg-white rounded-xl shadow-sm border p-6 space-y-6">
          {/* Color Settings */}
          <div>
            <h3 className="font-semibold mb-3">Color Settings</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {[
                { field: 'header_bg_color', label: 'Header Background' },
                { field: 'header_text_color', label: 'Header Text' },
                { field: 'footer_bg_color', label: 'Footer Background' },
                { field: 'footer_text_color', label: 'Footer Text (White)' },
                { field: 'card_bg_color', label: 'Card Background' },
                { field: 'card_text_color', label: 'Card Text' },
              ].map(({ field, label }) => (
                <div key={field}>
                  <label className="block text-xs text-gray-500 mb-1">{label}</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={(current as any)[field]}
                      onChange={(e) => updateColor(field, e.target.value)}
                      className="w-10 h-10 rounded cursor-pointer border"
                    />
                    <span className="text-xs font-mono">{(current as any)[field]}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Image Uploads */}
          <div>
            <h3 className="font-semibold mb-3">Image Settings (Super Admin Only)</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { type: 'header-image' as const, label: 'Header Image', path: current.header_image_path },
                { type: 'footer-image' as const, label: 'Footer Image', path: current.footer_image_path },
                { type: 'signature-image' as const, label: 'Authorized Signature', path: current.signature_image_path },
              ].map(({ type, label, path }) => (
                <div key={type} className="border rounded-lg p-4">
                  <p className="text-sm font-medium mb-2">{label}</p>
                  {path && <img src={path} alt={label} className="h-16 object-contain mb-2" />}
                  <label className="flex items-center gap-2 cursor-pointer text-blue-600 text-sm hover:text-blue-700">
                    <Upload size={16} />
                    <span>Upload Image</span>
                    <input type="file" accept="image/*" className="hidden"
                      onChange={(e) => e.target.files?.[0] && uploadImage(type, e.target.files[0])} />
                  </label>
                </div>
              ))}
            </div>
          </div>

          {/* Preview */}
          <div>
            <h3 className="font-semibold mb-3">Preview</h3>
            <div className="border rounded-lg overflow-hidden max-w-xs mx-auto">
              <div className="p-3 text-center" style={{ backgroundColor: current.header_bg_color, color: current.header_text_color }}>
                {current.header_image_path && <img src={current.header_image_path} alt="Header" className="h-8 mx-auto mb-1" />}
                <p className="text-sm font-bold">PASS HEADER</p>
              </div>
              <div className="p-4 text-center" style={{ backgroundColor: current.card_bg_color, color: current.card_text_color }}>
                <p className="text-sm">Card Content Area</p>
              </div>
              <div className="p-3 text-center" style={{ backgroundColor: current.footer_bg_color, color: current.footer_text_color }}>
                {current.signature_image_path && <img src={current.signature_image_path} alt="Signature" className="h-6 mx-auto mb-1" />}
                <p className="text-xs">Authorized Signature</p>
                {current.footer_image_path && <img src={current.footer_image_path} alt="Footer" className="h-6 mx-auto mt-1" />}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
