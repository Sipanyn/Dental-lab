import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../shared/api';
import { useAuth } from '../shared/hooks/useAuth';
import { Order } from '../shared/types';

export function AdminOrders() {
  const { hasRole } = useAuth();
  const navigate = useNavigate();

  if (!hasRole('ADMIN')) {
    navigate('/unauthorized', { replace: true });
    return null;
  }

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

  if (loading) return <div className="text-center py-20">Loading...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">All Orders</h1>
        <p className="text-gray-500">Every order in the system.</p>
      </div>

      <div className="bg-white rounded-xl shadow border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-4 py-3 text-sm font-semibold text-gray-600">Order #</th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-600">Dentist</th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-600">Technician</th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-600">Service</th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-600">Status</th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-600 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm text-gray-900 font-medium">{o.orderCode}</td>
                  <td className="px-4 py-3 text-sm text-gray-700">{o.dentist.fullName}</td>
                  <td className="px-4 py-3 text-sm text-gray-700">{o.technician ? o.technician.fullName : '—'}</td>
                  <td className="px-4 py-3 text-sm text-gray-700 capitalize">{o.serviceType.replace(/_/g, ' ')}</td>
                  <td className="px-4 py-3 text-sm"><span className={`px-2 py-1 rounded-full text-xs font-medium ${o.status === 'DELIVERED' ? 'bg-emerald-100 text-emerald-800' : o.status === 'PENDING_ASSIGNMENT' ? 'bg-amber-100 text-amber-800' : o.status === 'IN_PROGRESS' ? 'bg-teal-100 text-teal-800' : 'bg-gray-100 text-gray-800'}`}>{o.status.replace(/_/g, ' ').toLowerCase()}</span></td>
                  <td className="px-4 py-3 text-sm text-right">
                    {o.status === 'PENDING_ASSIGNMENT' && (
                      <button
                        onClick={() => changeStatus(o.id, 'ASSIGNED')}
                        className="text-blue-600 hover:text-blue-800 text-xs font-medium mr-2"
                      >
                        Assign
                      </button>
                    )}
                    {o.status === 'APPROVED' && (
                      <button
                        onClick={() => changeStatus(o.id, 'DELIVERED')}
                        className="text-green-600 hover:text-green-800 text-xs font-medium mr-2"
                      >
                        Deliver
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-500">No orders.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

async function changeStatus(orderId: string, newStatus: string) {
  try {
    await api.patch(`/orders/${orderId}/status`, { status: newStatus, note: 'Admin action' });
    window.location.reload();
  } catch (err: any) {
    alert(err.response?.data?.message || 'Status change failed');
  }
}
