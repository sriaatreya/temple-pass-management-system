import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api';
import toast from 'react-hot-toast';

export default function VehiclePassPrint() {
  const { id } = useParams();
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    api.get(`/vehicle-pass/${id}/print-data`).then((res) => setData(res.data)).catch(() => toast.error('Failed to load'));
  }, [id]);

  const handlePrint = async () => {
    window.print();
    try { await api.put(`/vehicle-pass/${id}/print`); } catch {}
  };

  if (!data) return <div className="text-center py-12">Loading...</div>;

  const { registration: reg, settings } = data;

  return (
    <div>
      <div className="no-print mb-4 flex gap-4">
        <button onClick={handlePrint} className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700">
          Print Vehicle Pass (A4)
        </button>
        <button onClick={() => window.history.back()} className="border px-6 py-2 rounded-lg hover:bg-gray-50">Back</button>
      </div>

      {/* A4 Printable Page */}
      <div className="vehicle-pass-page mx-auto bg-white border-2 border-gray-300 p-8 flex flex-col">
        {/* Header */}
        <div className="text-center p-4 rounded-t-lg" style={{
          backgroundColor: settings?.header_bg_color || '#065f46',
          color: settings?.header_text_color || '#ffffff',
        }}>
          {settings?.header_image_path && <img src={settings.header_image_path} alt="Header" className="h-16 mx-auto mb-2" />}
          <h1 className="text-2xl font-bold">VEHICLE PASS</h1>
          <p className="text-sm opacity-80">Temple Management Authority</p>
        </div>

        {/* Body */}
        <div className="flex-1 p-8 space-y-6">
          <div className="grid grid-cols-2 gap-6">
            <div>
              <p className="text-sm text-gray-500">Transaction ID</p>
              <p className="text-lg font-mono font-bold">{reg.transaction_id}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Date</p>
              <p className="text-lg font-medium">{new Date(reg.created_at).toLocaleDateString()}</p>
            </div>
          </div>

          <div className="border-2 border-gray-200 rounded-lg p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500 font-medium">Vehicle Number</p>
                <p className="text-2xl font-bold text-gray-900">{reg.vehicle_number}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 font-medium">Vehicle Type</p>
                <p className="text-lg font-medium">{reg.vehicle_type || '-'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 font-medium">Owner Name</p>
                <p className="text-lg font-medium">{reg.owner_name}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 font-medium">Department</p>
                <p className="text-lg font-medium">{reg.department_name}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 font-medium">Phone</p>
                <p className="text-lg font-medium">{reg.phone}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 font-medium">Purpose</p>
                <p className="text-lg font-medium">{reg.purpose || '-'}</p>
              </div>
            </div>
          </div>

          {/* QR Code */}
          <div className="flex justify-center">
            {reg.qr_code_data && <img src={reg.qr_code_data} alt="QR Code" className="w-48 h-48" />}
          </div>
        </div>

        {/* Footer */}
        <div className="text-center p-4 rounded-b-lg" style={{
          backgroundColor: settings?.footer_bg_color || '#065f46',
          color: settings?.footer_text_color || '#ffffff',
        }}>
          <div className="flex justify-between items-end px-8 mb-2">
            <div className="text-left">
              <div className="border-t border-white/50 pt-1 mt-8">
                <p className="text-xs">Applicant Signature</p>
              </div>
            </div>
            <div className="text-right">
              {settings?.signature_image_path ? (
                <div>
                  <img src={settings.signature_image_path} alt="Signature" className="h-10 ml-auto" />
                  <p className="text-xs">Authorized Signature</p>
                </div>
              ) : (
                <div className="border-t border-white/50 pt-1 mt-8">
                  <p className="text-xs">Authorized Signature</p>
                </div>
              )}
            </div>
          </div>
          {settings?.footer_image_path && <img src={settings.footer_image_path} alt="Footer" className="h-10 mx-auto" />}
        </div>
      </div>
    </div>
  );
}
