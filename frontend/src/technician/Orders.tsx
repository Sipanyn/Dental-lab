import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../shared/api';
import { useAuth } from '../shared/hooks/useAuth';
import { Order } from '../shared/types';

export function TechnicianOrders() {
  const { hasRole } = useAuth();
  const navigate = useNavigate();

  if (!hasRole(['TECHNICIAN', 'ADMIN'])) {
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

  const mine = orders.filter((o) => o.technicianId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Orders</h1>
        <p className="text-gray-500">Orders assigned to you.</p>
      </div>

      <div className="bg-white rounded-xl shadow border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-4 py-3 text-sm font-semibold text-gray-600">Order #</th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-600">Dentist</th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-600">Service</th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-600">Status</th>
              </tr>
            </thead>
            <tbody>
              {mine.map((o) => (
                <tr key={o.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm text-gray-900 font-medium">{o.orderCode}</td>
                  <td className="px-4 py-3 text-sm text-gray-700">{o.dentist.fullName}</td>
                  <td className="px-4 py-3 text-sm text-gray-700 capitalize">{o.serviceType.replace(/_/g, ' ')}</td>
                  <td className="px-4 py-3 text-sm">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      o.status === 'IN_PROGRESS' ? 'bg-teal-100 text-teal-800' :
                      o.status === 'TRY_IN' ? 'bg-indigo-100 text-indigo-800' :
                      o.status === 'ASSIGNED' ? 'bg-blue-100 text-blue-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {o.status.replace(/_/g, ' ').toLowerCase()}
                    </span>
                  </td>
                </tr>
              ))}
              {mine.length === 0 && (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-500">No orders assigned to you.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
