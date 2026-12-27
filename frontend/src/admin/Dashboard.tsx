import { useEffect, useState } from 'react';
import { api } from '../shared/api';
import { Order, User } from '../shared/types';

export function AdminDashboard() {
  const [users, setUsers] = useState<User[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const [uRes, oRes] = await Promise.all([
        api.get<User[]>('/users'),
        api.get<Order[]>('/orders'),
      ]);
      setUsers(uRes.data);
      setOrders(oRes.data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <div className="text-center py-20">Loading...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-500">System overview.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard title="Users" value={users.length} color="bg-indigo-500" />
        <StatCard title="Total Orders" value={orders.length} color="bg-blue-500" />
        <StatCard title="Pending Assignment" value={orders.filter((o) => o.status === 'PENDING_ASSIGNMENT').length} color="bg-amber-500" />
        <StatCard title="Delivered" value={orders.filter((o) => o.status === 'DELIVERED').length} color="bg-green-500" />
      </div>

      <div className="bg-white rounded-xl shadow border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Recent Orders</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-4 py-3 text-sm font-semibold text-gray-600">Order #</th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-600">Dentist</th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-600">Technician</th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-600">Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.slice(0, 10).map((o) => (
                <tr key={o.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm text-gray-900 font-medium">{o.orderCode}</td>
                  <td className="px-4 py-3 text-sm text-gray-700">{o.dentist.fullName}</td>
                  <td className="px-4 py-3 text-sm text-gray-700">{o.technician ? o.technician.fullName : '—'}</td>
                  <td className="px-4 py-3 text-sm"><span className={`px-2 py-1 rounded-full text-xs font-medium ${o.status === 'DELIVERED' ? 'bg-emerald-100 text-emerald-800' : o.status === 'PENDING_ASSIGNMENT' ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-800'}`}>{o.status.replace(/_/g, ' ').toLowerCase()}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, color }: { title: string; value: number; color: string }) {
  return (
    <div className={`p-5 rounded-lg shadow border ${color} text-white`}>
      <p className="text-sm opacity-90 uppercase tracking-wide">{title}</p>
      <div className="text-3xl font-bold mt-1">{value}</div>
    </div>
  );
}
