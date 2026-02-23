import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { IdCard, Car, Baby, TrendingUp } from 'lucide-react';

interface DashboardData {
  duty_pass: { registration_total: number; issued_total: number; pending: number; printed: number };
  vehicle_pass: { registration_total: number; issued_total: number; pending: number };
  children_tag: { registration_total: number; assigned_total: number; verified_total: number; remaining: number };
}

function StatCard({ title, icon: Icon, stats, color, link }: {
  title: string;
  icon: any;
  stats: { label: string; value: number }[];
  color: string;
  link: string;
}) {
  return (
    <Link to={link} className="bg-white rounded-xl shadow-sm border p-6 hover:shadow-md transition-shadow">
      <div className="flex items-center gap-3 mb-4">
        <div className={`p-2 rounded-lg ${color}`}>
          <Icon size={24} className="text-white" />
        </div>
        <h3 className="text-lg font-semibold text-gray-800">{title}</h3>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {stats.map((stat) => (
          <div key={stat.label}>
            <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
            <p className="text-xs text-gray-500">{stat.label}</p>
          </div>
        ))}
      </div>
    </Link>
  );
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [analysis, setAnalysis] = useState<any>(null);

  useEffect(() => {
    api.get('/dashboard/summary').then((res) => setData(res.data)).catch(() => {});
  }, []);

  const loadAnalysis = async () => {
    if (!fromDate || !toDate) return;
    try {
      const res = await api.get('/dashboard/analysis', { params: { from_date: fromDate, to_date: toDate } });
      setAnalysis(res.data);
    } catch {}
  };

  if (!data) return <div className="text-center py-12">Loading dashboard...</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <StatCard
          title="Duty Pass"
          icon={IdCard}
          color="bg-blue-600"
          link="/duty-pass"
          stats={[
            { label: 'Total Registrations', value: data.duty_pass.registration_total },
            { label: 'Issued', value: data.duty_pass.issued_total },
            { label: 'Pending', value: data.duty_pass.pending },
            { label: 'Printed', value: data.duty_pass.printed },
          ]}
        />
        <StatCard
          title="Vehicle Pass"
          icon={Car}
          color="bg-green-600"
          link="/vehicle-pass"
          stats={[
            { label: 'Total Registrations', value: data.vehicle_pass.registration_total },
            { label: 'Issued', value: data.vehicle_pass.issued_total },
            { label: 'Pending', value: data.vehicle_pass.pending },
          ]}
        />
        <StatCard
          title="Children Tags"
          icon={Baby}
          color="bg-orange-600"
          link="/children-tags"
          stats={[
            { label: 'Total Tags', value: data.children_tag.registration_total },
            { label: 'Assigned', value: data.children_tag.assigned_total },
            { label: 'Verified', value: data.children_tag.verified_total },
            { label: 'Remaining', value: data.children_tag.remaining },
          ]}
        />
      </div>

      {/* Date-wise Analysis */}
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <div className="flex items-center gap-3 mb-4">
          <TrendingUp size={20} className="text-blue-600" />
          <h2 className="text-lg font-semibold">Date-wise Analysis</h2>
        </div>
        <div className="flex flex-wrap gap-4 items-end">
          <div>
            <label className="block text-sm text-gray-600 mb-1">From Date</label>
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)}
              className="border rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">To Date</label>
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)}
              className="border rounded-lg px-3 py-2 text-sm" />
          </div>
          <button onClick={loadAnalysis}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">
            Show Analysis
          </button>
        </div>

        {analysis && (
          <div className="mt-6 overflow-x-auto">
            <h3 className="font-medium text-gray-700 mb-2">Duty Pass Registrations by Date</h3>
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 px-3">Date</th>
                  <th className="text-left py-2 px-3">Status</th>
                  <th className="text-right py-2 px-3">Count</th>
                </tr>
              </thead>
              <tbody>
                {analysis.duty_pass?.map((row: any, i: number) => (
                  <tr key={i} className="border-b">
                    <td className="py-2 px-3">{row.date}</td>
                    <td className="py-2 px-3">{row.status}</td>
                    <td className="py-2 px-3 text-right">{row.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
