import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../shared/api';
import { useAuth } from '../shared/hooks/useAuth';
import { Order, OrderStatus } from '../shared/types';

type OrderItemForm = {
  _key: string;
  productName: string;
  description: string;
  quantity: number;
  unitPrice: number;
  material: string;
  notes: string;
};

export function DentistOrders() {
  const { hasRole } = useAuth();
  const navigate = useNavigate();

  if (!hasRole(['DENTIST', 'ADMIN'])) {
    navigate('/unauthorized', { replace: true });
    return null;
  }

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [detail, setDetail] = useState<Order | null>(null);

  const [form, setForm] = useState<{
    description: string;
    serviceType: string;
    priority: string;
    dueDate: string;
    technicianId: string;
  }>({
    description: '',
    serviceType: 'CROWN_BRIDGE',
    priority: 'NORMAL',
    dueDate: '',
    technicianId: '',
  });
  const [items, setItems] = useState<OrderItemForm[]>([]);
  const [createError, setCreateError] = useState('');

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

  const addItem = () => {
    const newItem: OrderItemForm = {
      _key: Date.now().toString(),
      productName: '',
      description: '',
      quantity: 1,
      unitPrice: 0,
      material: '',
      notes: '',
    };
    setItems([...items, newItem]);
  };

  const removeItem = (key: string) => setItems(items.filter((i) => i._key !== key));

  const updateItem = (key: string, field: string, value: any) => {
    setItems(items.map((i) => (i._key === key ? { ...i, [field]: value } : i)));
  };

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreateError('');
    try {
      await api.post('/orders', {
        description: form.description || null,
        serviceType: form.serviceType,
        priority: form.priority,
        dueDate: form.dueDate || null,
        technicianId: form.technicianId || null,
      });
      setForm({
        description: '',
        serviceType: 'CROWN_BRIDGE',
        priority: 'NORMAL',
        dueDate: '',
        technicianId: '',
      });
      setItems([]);
      setCreateOpen(false);
      load();
    } catch (err: any) {
      setCreateError(err.response?.data?.message || 'Failed to create order');
    }
  }

  async function changeStatus(newStatus: OrderStatus) {
    if (!detail) return;
    const note = window.prompt(`Note for changing to ${newStatus.replace(/_/g, ' ')}?`);
    try {
      await api.patch(`/orders/${detail.id}/status`, { status: newStatus, note });
      setDetail(null);
      load();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Status change failed');
    }
  }

  const allowedTransitions: Record<OrderStatus, OrderStatus[]> = {
    PENDING_ASSIGNMENT: ['CANCELLED'],
    ASSIGNED: [],
    IN_PROGRESS: [],
    TRY_IN: ['APPROVED', 'NEEDS_REVISION'],
    APPROVED: [],
    NEEDS_REVISION: [],
    DELIVERED: [],
    CANCELLED: [],
  };

  if (loading) return <div className="text-center py-20">Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Orders</h1>
          <p className="text-gray-500">Orders you created for the lab.</p>
        </div>
        <button onClick={() => setCreateOpen(true)} className="bg-teal-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-teal-700">
          New Order
        </button>
      </div>

      {createError && <div className="p-3 rounded bg-red-50 text-red-700 text-sm border border-red-100">{createError}</div>}

      <div className="bg-white rounded-xl shadow border border-gray-100 overflow-hidden">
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
                      onClick={() => setDetail(o)}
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

      <CreateOrderDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        form={form}
        setForm={setForm}
        items={items}
        addItem={addItem}
        removeItem={removeItem}
        updateItem={updateItem}
        onSubmit={handleCreate}
        error={createError}
      />

      {detail && (
        <OrderDetailDialog
          open={!!detail}
          order={detail}
          onClose={() => setDetail(null)}
          onStatusChange={changeStatus}
          allowedTransitions={allowedTransitions[detail.status] || []}
        />
      )}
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

function CreateOrderDialog({
  open,
  onClose,
  form,
  setForm,
  items,
  addItem,
  removeItem,
  updateItem,
  onSubmit,
  error,
}: {
  open: boolean; onClose: () => void; form: any; setForm: any; items: any[];
  addItem: () => void; removeItem: (k: string) => void; updateItem: (k: string, f: string, v: any) => void;
  onSubmit: (e: React.FormEvent) => void; error: string;
}) {
  const serviceTypes = ['FULL_DENTURE', 'PARTIAL_DENTURE', 'CROWN_BRIDGE', 'IMPLANT', 'ORTHODONTICS', 'CAD_CAM'];
  return (
    <div className={`fixed inset-0 z-50 ${open ? 'flex' : 'hidden'} items-center justify-center`}>
      <div className="fixed inset-0 bg-black opacity-50 backdrop-blur-sm" onClick={onClose} />
      <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-2xl relative z-10 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">New Order</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">✕</button>
        </div>
        {error && <div className="mb-4 p-3 rounded bg-red-50 text-red-700 text-sm border border-red-100">{error}</div>}
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Service type</label>
            <select value={form.serviceType} onChange={(e) => setForm({ ...form, serviceType: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none">
              {serviceTypes.map((s) => (
                <option key={s} value={s}>{s.replace(/_/g, ' ').toLowerCase()}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none">
                <option>LOW</option><option>NORMAL</option><option>HIGH</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Due date</label>
              <input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Technician (optional)</label>
            <select value={form.technicianId} onChange={(e) => setForm({ ...form, technicianId: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none">
              <option value="">Leave unassigned (admin will assign)</option>
            </select>
            <p className="text-xs text-gray-500 mt-1">Technicians will appear here once created by an admin.</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none" rows={3} />
          </div>

          <div className="border-t pt-4">
            <h3 className="font-semibold text-gray-900 mb-3">Order Items</h3>
            <div className="space-y-3">
              {items.map((item) => (
                <div key={item._key} className="border rounded-lg p-3 bg-gray-50">
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-2 mb-2">
                    <input placeholder="Product name" value={item.productName} onChange={(e) => updateItem(item._key, 'productName', e.target.value)} className="px-2 py-1 border rounded text-sm" />
                    <input placeholder="Description" value={item.description} onChange={(e) => updateItem(item._key, 'description', e.target.value)} className="px-2 py-1 border rounded text-sm" />
                    <input type="number" placeholder="Qty" value={item.quantity} onChange={(e) => updateItem(item._key, 'quantity', e.target.value)} className="px-2 py-1 border rounded text-sm" />
                    <input type="number" step="0.01" placeholder="Unit price" value={item.unitPrice} onChange={(e) => updateItem(item._key, 'unitPrice', e.target.value)} className="px-2 py-1 border rounded text-sm" />
                    <input placeholder="Material" value={item.material} onChange={(e) => updateItem(item._key, 'material', e.target.value)} className="px-2 py-1 border rounded text-sm" />
                  </div>
                  <button type="button" onClick={() => removeItem(item._key)} className="text-xs text-red-600 hover:underline">Remove item</button>
                </div>
              ))}
              <button type="button" onClick={addItem} className="text-sm text-teal-600 hover:underline flex items-center gap-1">+ Add item</button>
            </div>
          </div>

          <div className="flex justify-end gap-2 mt-6">
            <button type="button" onClick={onClose} className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-teal-600 text-white rounded-lg font-medium hover:bg-teal-700">Create Order</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function OrderDetailDialog({
  open,
  order,
  onClose,
  onStatusChange,
  allowedTransitions,
}: {
  open: boolean; order: Order; onClose: () => void; onStatusChange: (s: OrderStatus) => void;
  allowedTransitions: OrderStatus[];
}) {
  return (
    <div className={`fixed inset-0 z-50 ${open ? 'flex' : 'hidden'} items-center justify-center`}>
      <div className="fixed inset-0 bg-black opacity-50 backdrop-blur-sm" onClick={onClose} />
      <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-2xl relative z-10 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">Order {order.orderCode}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">✕</button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="space-y-2">
            <p className="text-sm text-gray-500">Service type</p>
            <p className="font-medium capitalize">{order.serviceType.replace(/_/g, ' ')}</p>
          </div>
          <div className="space-y-2">
            <p className="text-sm text-gray-500">Status</p>
            <StatusBadge status={order.status} />
          </div>
          <div className="space-y-2">
            <p className="text-sm text-gray-500">Priority</p>
            <p className="font-medium capitalize">{order.priority}</p>
          </div>
          <div className="space-y-2">
            <p className="text-sm text-gray-500">Technician</p>
            <p className="font-medium">{order.technician ? order.technician.fullName : 'Unassigned'}</p>
          </div>
          {order.dueDate && (
            <div className="space-y-2">
              <p className="text-sm text-gray-500">Due date</p>
              <p className="font-medium">{new Date(order.dueDate).toLocaleDateString()}</p>
            </div>
          )}
        </div>

        {order.description && (
          <div className="mb-6 p-4 rounded-lg bg-gray-50 border border-gray-200">
            <p className="text-sm text-gray-700">{order.description}</p>
          </div>
        )}

        <div className="mb-6">
          <h3 className="font-semibold text-gray-900 mb-3">Status History</h3>
          <div className="space-y-2">
            {order.statusLogs.map((log) => (
              <div key={log.id} className="flex items-center gap-3 text-xs text-gray-600">
                <span className="w-24">{log.fromStatus ? log.fromStatus.replace(/_/g,' ').toLowerCase() : '—'} → {log.toStatus.replace(/_/g,' ').toLowerCase()}</span>
                <span className="flex-1">{log.changedByUser?.fullName}</span>
                <span>{new Date(log.createdAt).toLocaleString()}</span>
                {log.note && <span className="text-gray-400">— {log.note}</span>}
              </div>
            ))}
          </div>
        </div>

        <div className="border-t pt-4">
          <h3 className="font-semibold text-gray-900 mb-3">Change Status</h3>
          <p className="text-xs text-gray-500 mb-3">Allowed transitions per lab policy.</p>
          <div className="flex flex-wrap gap-2">
            {allowedTransitions.length === 0 ? (
              <span className="text-xs text-gray-500">No further transitions allowed.</span>
            ) : (
              allowedTransitions.map((s) => (
                <button
                  key={s}
                  onClick={() => onStatusChange(s as OrderStatus)}
                  className="px-3 py-1.5 rounded border text-xs font-medium hover:bg-gray-100 transition"
                >
                  {s.replace(/_/g, ' ').toLowerCase()}
                </button>
              ))
            )}
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button onClick={onClose} className="bg-teal-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-teal-700">Close</button>
        </div>
      </div>
    </div>
  );
}
