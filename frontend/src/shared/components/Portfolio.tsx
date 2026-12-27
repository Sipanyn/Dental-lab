import { useEffect, useState } from 'react';
import { api } from '../api';
import { PortfolioItem, ServiceType } from '../types';

type ServiceTypeLabel = Record<ServiceType, string>;
const SERVICE_LABELS: ServiceTypeLabel = {
  FULL_DENTURE: 'Full Denture',
  PARTIAL_DENTURE: 'Partial Denture',
  CROWN_BRIDGE: 'Crown & Bridge',
  IMPLANT: 'Implant',
  ORTHODONTICS: 'Orthodontics',
  CAD_CAM: 'CAD/CAM',
};

export function Portfolio({ admin }: { admin?: boolean } = {}) {
  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    load();
  }, [admin]);

  async function load() {
    try {
      const path = admin ? '/portfolio/admin' : '/portfolio';
      const { data } = await api.get<PortfolioItem[]>(path);
      setItems(data);
    } catch {
      setError('Failed to load portfolio');
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <div className="text-center py-20">Loading...</div>;

  if (admin) {
    return <AdminPortfolio items={items} onRefresh={load} />;
  }

  const published = items.filter((i) => i.isPublished);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Portfolio</h1>
        <p className="text-gray-500">Our laboratory work.</p>
      </div>
      {error && <div className="p-3 rounded bg-red-50 text-red-700 text-sm border border-red-100">{error}</div>}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {published.map((item) => (
          <div key={item.id} className="bg-white rounded-xl shadow border border-gray-100 overflow-hidden">
            <img src={item.imageUrl} alt={item.title} className="w-full h-48 object-cover" />
            <div className="p-4">
              <h3 className="font-semibold text-gray-900">{item.title}</h3>
              <p className="text-sm text-gray-500 mb-2">{SERVICE_LABELS[item.category]}</p>
              {item.description && <p className="text-sm text-gray-700">{item.description}</p>}
            </div>
          </div>
        ))}
        {published.length === 0 && (
          <div className="col-span-3 text-center py-12 text-gray-500">No published portfolio items.</div>
        )}
      </div>
    </div>
  );
}

function AdminPortfolio({ items, onRefresh }: { items: PortfolioItem[]; onRefresh: () => void }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PortfolioItem | null>(null);
  const [form, setForm] = useState<{
    title: string;
    description: string;
    imageUrl: string;
    beforeImageUrl: string;
    category: ServiceType;
    isPublished: boolean;
  }>({
    title: '',
    description: '',
    imageUrl: '',
    beforeImageUrl: '',
    category: 'CROWN_BRIDGE',
    isPublished: true,
  });
  const [error, setError] = useState('');

  const serviceTypes: ServiceType[] = ['FULL_DENTURE', 'PARTIAL_DENTURE', 'CROWN_BRIDGE', 'IMPLANT', 'ORTHODONTICS', 'CAD_CAM'];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      if (editing) {
        await api.patch(`/portfolio/admin/${editing.id}`, {
          title: form.title,
          description: form.description || null,
          imageUrl: form.imageUrl,
          beforeImageUrl: form.beforeImageUrl || null,
          category: form.category,
          isPublished: form.isPublished,
        });
      } else {
        await api.post('/portfolio/admin', {
          title: form.title,
          description: form.description || null,
          imageUrl: form.imageUrl,
          beforeImageUrl: form.beforeImageUrl || null,
          category: form.category,
          isPublished: form.isPublished,
        });
      }
      setOpen(false);
      setEditing(null);
      setForm({ title: '', description: '', imageUrl: '', beforeImageUrl: '', category: 'CROWN_BRIDGE', isPublished: true });
      onRefresh();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save portfolio item');
    }
  }

  async function togglePublish(item: PortfolioItem) {
    try {
      await api.patch(`/portfolio/admin/${item.id}`, { isPublished: !item.isPublished });
      onRefresh();
    } catch {
      // ignore
    }
  }

  async function removeItem(item: PortfolioItem) {
    if (!window.confirm('Delete this portfolio item?')) return;
    try {
      await api.delete(`/portfolio/admin/${item.id}`);
      onRefresh();
    } catch {
      // ignore
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Portfolio Management</h1>
          <p className="text-gray-500">Manage published laboratory work.</p>
        </div>
        <button
          onClick={() => { setEditing(null); setForm({ title: '', description: '', imageUrl: '', beforeImageUrl: '', category: 'CROWN_BRIDGE', isPublished: true }); setOpen(true); }}
          className="bg-teal-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-teal-700"
        >
          Add Item
        </button>
      </div>

      {error && <div className="p-3 rounded bg-red-50 text-red-700 text-sm border border-red-100">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {items.map((item) => (
          <div key={item.id} className="bg-white rounded-xl shadow border border-gray-100 overflow-hidden flex flex-col">
            <img src={item.imageUrl} alt={item.title} className="w-full h-48 object-cover" />
            <div className="p-4 flex-1 flex flex-col">
              <h3 className="font-semibold text-gray-900">{item.title}</h3>
              <p className="text-sm text-gray-500 mb-2">{SERVICE_LABELS[item.category]}</p>
              {item.description && <p className="text-sm text-gray-700 mb-3">{item.description}</p>}
              <div className="flex items-center justify-between mt-auto pt-3 border-t border-gray-100">
                <span className={`text-xs font-medium ${item.isPublished ? 'text-green-600' : 'text-gray-500'}`}>
                  {item.isPublished ? 'Published' : 'Unpublished'}
                </span>
                <button
                  onClick={() => togglePublish(item)}
                  className="text-xs font-medium px-2 py-1 rounded border hover:bg-gray-50 transition"
                >
                  {item.isPublished ? 'Unpublish' : 'Publish'}
                </button>
              </div>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => { setEditing(item); setForm({ title: item.title, description: item.description || '', imageUrl: item.imageUrl, beforeImageUrl: item.beforeImageUrl || '', category: item.category, isPublished: item.isPublished }); setOpen(true); }}
                  className="flex-1 text-xs bg-blue-50 text-blue-600 px-2 py-1 rounded border border-blue-200 hover:bg-blue-100"
                >
                  Edit
                </button>
                <button
                  onClick={() => removeItem(item)}
                  className="flex-1 text-xs bg-red-50 text-red-600 px-2 py-1 rounded border border-red-200 hover:bg-red-100"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <div className="col-span-3 text-center py-12 text-gray-500">No portfolio items.</div>
        )}
      </div>

      <div className={`fixed inset-0 z-50 ${open ? 'flex' : 'hidden'} items-center justify-center`}>
        <div className="fixed inset-0 bg-black opacity-50 backdrop-blur-sm" onClick={() => setOpen(false)} />
        <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-md relative z-10">
          <h2 className="text-xl font-bold mb-4">{editing ? 'Edit' : 'Add'} Portfolio Item</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
                rows={3}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Image URL</label>
              <input
                required
                type="url"
                value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Before Image URL (optional)</label>
              <input
                type="url"
                value={form.beforeImageUrl}
                onChange={(e) => setForm({ ...form, beforeImageUrl: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as ServiceType })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none bg-white"
              >
                {serviceTypes.map((s) => (
                  <option key={s} value={s}>{SERVICE_LABELS[s]}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <input
                id="isPublished"
                checked={form.isPublished}
                onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                className="rounded border-gray-300 text-teal-600 focus:ring-teal-500"
              />
              <label htmlFor="isPublished" className="text-sm text-gray-700">Published</label>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-teal-600 text-white rounded-lg font-medium hover:bg-teal-700">Save</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
