import { useState, useEffect } from 'react';
import { api } from '../api';
import { Message } from '../types';

export function Messages() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<{ orderId: string; receiverId: string; body: string }>({
    orderId: '',
    receiverId: '',
    body: '',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const { data } = await api.get<Message[]>('/messages/me');
      setMessages(data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/messages', {
        orderId: form.orderId || undefined,
        receiverId: form.receiverId,
        body: form.body,
      });
      setForm({ orderId: '', receiverId: '', body: '' });
      load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to send message');
    }
  }

  async function markRead(id: string) {
    try {
      await api.patch(`/messages/${id}/read`);
      load();
    } catch {
      // ignore
    }
  }

  if (loading) return <div className="text-center py-20">Loading...</div>;

  const unread = messages.filter((m) => !m.isRead);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Messages</h1>
        <p className="text-gray-500">{unread.length} unread</p>
      </div>

      {error && <div className="p-3 rounded bg-red-50 text-red-700 text-sm border border-red-100">{error}</div>}

      <div className="bg-white rounded-xl shadow border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-4 py-3 text-sm font-semibold text-gray-600">From</th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-600">Order</th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-600">Message</th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-600">Status</th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-600 text-right">Time</th>
              </tr>
            </thead>
            <tbody>
              {messages.map((m) => (
                <tr
                  key={m.id}
                  onClick={() => !m.isRead && markRead(m.id)}
                  className={`border-b border-gray-100 hover:bg-gray-50 cursor-pointer ${!m.isRead ? 'bg-blue-50' : ''}`}
                >
                  <td className="px-4 py-3 text-sm text-gray-900 font-medium">{m.sender?.fullName || 'Unknown'}</td>
                  <td className="px-4 py-3 text-sm text-gray-700">{m.order?.orderCode || '—'}</td>
                  <td className="px-4 py-3 text-sm text-gray-700 truncate max-w-xs">{m.body}</td>
                  <td className="px-4 py-3 text-sm">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${m.isRead ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>
                      {m.isRead ? 'Read' : 'Unread'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-500 text-right">{new Date(m.createdAt).toLocaleString()}</td>
                </tr>
              ))}
              {messages.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-500">No messages.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow border border-gray-100 p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Send Message</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Receiver</label>
            <input
              required
              placeholder="Receiver user ID"
              value={form.receiverId}
              onChange={(e) => setForm({ ...form, receiverId: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Order ID (optional)</label>
            <input
              placeholder="Order ID"
              value={form.orderId}
              onChange={(e) => setForm({ ...form, orderId: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Body</label>
            <textarea
              required
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
              rows={3}
            />
          </div>
          <button type="submit" className="bg-teal-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-teal-700">
            Send
          </button>
        </form>
      </div>

      <div className="text-xs text-gray-500 mt-2">
        Mark messages as read by clicking on them in the list (receiver only).
      </div>
    </div>
  );
}
