import { useEffect, useState } from 'react';
import { api } from '../shared/api';
import { Order } from '../shared/types';

export function DentistDashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const { data } = await api.get<Order[]>('/orders');
      setOrders(data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }

  const stats = {
    total: orders.length,
    pendingAssignment: orders.filter((o) => o.status === 'PENDING_ASSIGNMENT').length,
    tryIn: orders.filter((o) => o.status === 'TRY_IN').length,
    delivered: orders.filter((o) => o.status === 'DELIVERED').length,
  };

  if (loading) return <div className="text-center py-20">Loading...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dentist Dashboard</h1>
        <p className="text-gray-500">Manage your orders and communicate with the lab.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard title="Total Orders" value={stats.total} color="bg-blue-500" />
        <StatCard title="Pending Assignment" value={stats.pendingAssignment} color="bg-amber-500" />
        <StatCard title="At Try-In" value={stats.tryIn} color="bg-teal-500" />
        <StatCard title="Delivered" value={stats.delivered} color="bg-green-500" />
      </div>

      <div className="bg-white rounded-xl shadow border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">My Orders</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-4 py-3 text-sm font-semibold text-gray-600">Order #</th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-600">Service</th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-600">Status</th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-600">Technician</th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-600 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-b border-gray-100 hover:bg-gray-50 group">
                  <td className="px-4 py-3 text-sm text-gray-900 font-medium">{o.orderCode}</td>
                  <td className="px-4 py-3 text-sm text-gray-700 capitalize">{o.serviceType.replace(/_/g, ' ')}</td>
                  <td className="px-4 py-3 text-sm"><StatusBadge status={o.status} /></td>
                  <td className="px-4 py-3 text-sm text-gray-700">{o.technician ? o.technician.fullName : '—'}</td>
                  <td className="px-4 py-3 text-sm text-right">
                    <button
                      onClick={() => { window.location.hash = ''; }}
                      className="text-teal-600 hover:text-teal-800 font-medium text-sm"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-500">No orders yet.</td></tr>
              )}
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

function StatusBadge({ status }: { status: string }) {
  const variants: Record<string, string> = {
    PENDING_ASSIGNMENT: 'bg-amber-100 text-amber-800',
    ASSIGNED: 'bg-blue-100 text-blue-800',
    IN_PROGRESS: 'bg-teal-100 text-teal-800',
    TRY_IN: 'bg-indigo-100 text-indigo-800',
    APPROVED: 'bg-green-100 text-green-800',
    NEEDS_REVISION: 'bg-orange-100 text-orange-800',
    DELIVERED: 'bg-emerald-100 text-emerald-800',
    CANCELLED: 'bg-red-100 text-red-800',
  };
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${variants[status] || 'bg-gray-100 text-gray-800'}`}>
      {status.replace(/_/g, ' ').toLowerCase()}
    </span>
  );
}
