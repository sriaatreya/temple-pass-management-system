import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import toast from 'react-hot-toast';

export default function DutyPassPrint() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.get(`/duty-pass/${id}/print-data`).then((res) => setData(res.data)).catch(() => {
      toast.error('Failed to load pass data');
    });
  }, [id]);

  const handlePrint = async () => {
    window.print();
    // Mark as printed after printing
    try {
      await api.put(`/duty-pass/${id}/print`);
      toast.success('Pass printed successfully');
    } catch {}
  };

  const handleBackAndNext = () => {
    // After printing, go back to list for next pass
    navigate('/duty-pass');
  };

  if (!data) return <div className="text-center py-12">Loading pass data...</div>;

  const { registration: reg, photo_url, settings } = data;

  return (
    <div>
      <div className="no-print mb-4 flex gap-4 items-center flex-wrap">
        <button
          onClick={handlePrint}
          className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 font-medium"
        >
          Print Duty Pass (4x6)
        </button>
        <button
          onClick={handleBackAndNext}
          className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 font-medium"
        >
          Back to List (Next Pass)
        </button>
        <button
          onClick={() => window.history.back()}
          className="border px-6 py-2 rounded-lg hover:bg-gray-50"
        >
          Back
        </button>
        <p className="text-sm text-gray-500">
          After printing, click "Back to List" to issue the next pass from the same PC.
        </p>
      </div>

      {/* Printable Card - 4x6 inches */}
      <div ref={printRef} className="duty-pass-card mx-auto border-2 border-gray-300 rounded-lg overflow-hidden flex flex-col"
        style={{ backgroundColor: settings?.card_bg_color || '#ffffff' }}>
        
        {/* Header */}
        <div className="p-3 text-center" style={{
          backgroundColor: settings?.header_bg_color || '#1e40af',
          color: settings?.header_text_color || '#ffffff',
        }}>
          {settings?.header_image_path && (
            <img src={settings.header_image_path} alt="Header" className="h-12 mx-auto mb-1" />
          )}
          <h2 className="text-lg font-bold">DUTY PASS</h2>
          <p className="text-xs opacity-80">Temple Management Authority</p>
        </div>

        {/* Body */}
        <div className="flex-1 p-4 space-y-3" style={{ color: settings?.card_text_color || '#000000' }}>
          {/* Photo from server */}
          <div className="flex justify-center">
            {photo_url ? (
              <img src={photo_url} alt="Photo" className="w-24 h-28 object-cover border-2 border-gray-300 rounded" />
            ) : (
              <div className="w-24 h-28 bg-gray-200 border-2 border-gray-300 rounded flex items-center justify-center text-gray-400 text-xs">
                Photo
              </div>
            )}
          </div>

          <div className="text-center">
            <p className="text-lg font-bold">{reg.name}</p>
            <p className="text-sm text-gray-600">{reg.designation || ''}</p>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <p className="text-gray-500">Transaction ID</p>
              <p className="font-mono font-bold">{reg.transaction_id}</p>
            </div>
            <div>
              <p className="text-gray-500">Phone</p>
              <p className="font-medium">{reg.phone}</p>
            </div>
            <div>
              <p className="text-gray-500">Department</p>
              <p className="font-medium">{reg.department_name}</p>
            </div>
            <div>
              <p className="text-gray-500">Duty Point</p>
              <p className="font-medium">{reg.duty_point_name || '-'}</p>
            </div>
          </div>

          {/* QR Code */}
          <div className="flex justify-center">
            {reg.qr_code_data && (
              <img src={reg.qr_code_data} alt="QR Code" className="w-28 h-28" />
            )}
          </div>
        </div>

        {/* Footer - white text on colored background */}
        <div className="p-3 text-center" style={{
          backgroundColor: settings?.footer_bg_color || '#1e40af',
          color: '#ffffff',
        }}>
          {settings?.signature_image_path && (
            <div className="mb-1">
              <img src={settings.signature_image_path} alt="Signature" className="h-8 mx-auto" />
              <p className="text-xs">Authorized Signature</p>
            </div>
          )}
          {settings?.footer_image_path && (
            <img src={settings.footer_image_path} alt="Footer" className="h-8 mx-auto" />
          )}
          {!settings?.signature_image_path && !settings?.footer_image_path && (
            <p className="text-xs">Authorized Signature</p>
          )}
        </div>
      </div>
    </div>
  );
}
