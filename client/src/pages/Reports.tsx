import { useState } from 'react';
import api from '../api';
import toast from 'react-hot-toast';
import { Download, FileText } from 'lucide-react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';

export default function Reports() {
  const [reportType, setReportType] = useState<'abstract' | 'detail'>('abstract');
  const [entityType, setEntityType] = useState('duty_pass');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [fromTxn, setFromTxn] = useState('');
  const [toTxn, setToTxn] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [report, setReport] = useState<any>(null);

  const loadReport = async () => {
    if (!fromDate || !toDate) { toast.error('Please select date range'); return; }
    try {
      if (reportType === 'abstract') {
        const res = await api.get('/dashboard/report/abstract', {
          params: { from_date: fromDate, to_date: toDate, from_transaction: fromTxn || undefined, to_transaction: toTxn || undefined },
        });
        setReport(res.data);
      } else {
        const res = await api.get('/dashboard/report/detail', {
          params: { from_date: fromDate, to_date: toDate, entity_type: entityType, status: statusFilter || undefined },
        });
        setReport(res.data);
      }
    } catch {
      toast.error('Failed to load report');
    }
  };

  const exportExcel = () => {
    if (!report) return;
    let data: any[];
    if (reportType === 'abstract') {
      data = [report.duty_pass];
    } else {
      data = report.records;
    }
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Report');
    XLSX.writeFile(wb, `report_${reportType}_${fromDate}_${toDate}.xlsx`);
    toast.success('Excel downloaded');
  };

  const exportPDF = () => {
    if (!report) return;
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text(`Temple Pass Management - ${reportType === 'abstract' ? 'Abstract' : 'Detail'} Report`, 14, 20);
    doc.setFontSize(10);
    doc.text(`From: ${fromDate}  To: ${toDate}`, 14, 30);

    if (reportType === 'abstract' && report.duty_pass) {
      doc.setFontSize(12);
      doc.text('Duty Pass Summary', 14, 45);
      doc.setFontSize(10);
      const dp = report.duty_pass;
      doc.text(`Total: ${dp.total}`, 14, 55);
      doc.text(`Pending: ${dp.pending}`, 14, 62);
      doc.text(`Approved: ${dp.approved}`, 14, 69);
      doc.text(`Issued: ${dp.issued}`, 14, 76);
      doc.text(`Printed: ${dp.printed}`, 14, 83);
    } else if (report.records) {
      let y = 45;
      doc.setFontSize(10);
      doc.text(`Total Records: ${report.total}`, 14, y);
      y += 10;
      report.records.slice(0, 30).forEach((rec: any, i: number) => {
        const text = `${i + 1}. ${rec.transaction_id || rec.tag_number || ''} - ${rec.name || rec.child_name || ''} - ${rec.status}`;
        doc.text(text, 14, y);
        y += 7;
        if (y > 280) { doc.addPage(); y = 20; }
      });
    }

    doc.save(`report_${reportType}_${fromDate}_${toDate}.pdf`);
    toast.success('PDF downloaded');
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Reports</h1>

      {/* Filter Controls */}
      <div className="bg-white rounded-xl shadow-sm border p-6 space-y-4">
        <div className="flex gap-4 flex-wrap">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Report Type</label>
            <select value={reportType} onChange={(e) => setReportType(e.target.value as any)} className="border rounded-lg px-3 py-2 text-sm">
              <option value="abstract">Abstract Report</option>
              <option value="detail">Detail Report</option>
            </select>
          </div>
          {reportType === 'detail' && (
            <div>
              <label className="block text-xs text-gray-500 mb-1">Entity Type</label>
              <select value={entityType} onChange={(e) => setEntityType(e.target.value)} className="border rounded-lg px-3 py-2 text-sm">
                <option value="duty_pass">Duty Pass</option>
                <option value="vehicle_pass">Vehicle Pass</option>
                <option value="children_tag">Children Tag</option>
              </select>
            </div>
          )}
          <div>
            <label className="block text-xs text-gray-500 mb-1">From Date</label>
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="border rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">To Date</label>
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="border rounded-lg px-3 py-2 text-sm" />
          </div>
          {reportType === 'abstract' && (
            <>
              <div>
                <label className="block text-xs text-gray-500 mb-1">From Transaction</label>
                <input type="text" value={fromTxn} onChange={(e) => setFromTxn(e.target.value)} className="border rounded-lg px-3 py-2 text-sm" placeholder="DP..." />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">To Transaction</label>
                <input type="text" value={toTxn} onChange={(e) => setToTxn(e.target.value)} className="border rounded-lg px-3 py-2 text-sm" placeholder="DP..." />
              </div>
            </>
          )}
          {reportType === 'detail' && (
            <div>
              <label className="block text-xs text-gray-500 mb-1">Status</label>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="border rounded-lg px-3 py-2 text-sm">
                <option value="">All</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="issued">Issued</option>
                <option value="printed">Printed</option>
              </select>
            </div>
          )}
        </div>
        <div className="flex gap-2">
          <button onClick={loadReport} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 flex items-center gap-1">
            <FileText size={16} /> Generate Report
          </button>
          {report && (
            <>
              <button onClick={exportExcel} className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-green-700 flex items-center gap-1">
                <Download size={16} /> Download Excel
              </button>
              <button onClick={exportPDF} className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-red-700 flex items-center gap-1">
                <Download size={16} /> Download PDF
              </button>
            </>
          )}
        </div>
      </div>

      {/* Report Display */}
      {report && reportType === 'abstract' && report.duty_pass && (
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h2 className="text-lg font-semibold mb-4">Abstract Report: Duty Pass Registration</h2>
          <p className="text-sm text-gray-500 mb-4">Period: {fromDate} to {toDate}</p>
          <div className="grid grid-cols-5 gap-4">
            {Object.entries(report.duty_pass).map(([key, value]) => (
              <div key={key} className="border rounded-lg p-4 text-center">
                <p className="text-2xl font-bold">{String(value)}</p>
                <p className="text-xs text-gray-500 capitalize">{key}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {report && reportType === 'detail' && report.records && (
        <div className="bg-white rounded-xl shadow-sm border overflow-x-auto">
          <div className="p-4 border-b">
            <h2 className="text-lg font-semibold">Detail Report: {entityType.replace('_', ' ')}</h2>
            <p className="text-sm text-gray-500">Total Records: {report.total} | Period: {fromDate} to {toDate}</p>
          </div>
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left py-3 px-4">#</th>
                <th className="text-left py-3 px-4">Transaction/Tag</th>
                <th className="text-left py-3 px-4">Name</th>
                <th className="text-left py-3 px-4">Status</th>
                <th className="text-left py-3 px-4">Date</th>
              </tr>
            </thead>
            <tbody>
              {report.records.map((rec: any, i: number) => (
                <tr key={i} className="border-t">
                  <td className="py-2 px-4">{i + 1}</td>
                  <td className="py-2 px-4 font-mono text-xs">{rec.transaction_id || `#${rec.tag_number}`}</td>
                  <td className="py-2 px-4">{rec.name || rec.owner_name || rec.child_name || '-'}</td>
                  <td className="py-2 px-4">
                    <span className="px-2 py-0.5 rounded-full text-xs bg-gray-100">{rec.status}</span>
                  </td>
                  <td className="py-2 px-4 text-xs">{rec.created_at ? new Date(rec.created_at).toLocaleDateString() : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
