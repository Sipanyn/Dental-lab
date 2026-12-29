import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../shared/api";
import { useAuth } from "../shared/hooks/useAuth";
import { User } from "../shared/types";

export function AdminUsers() {
  const { hasRole } = useAuth();
  const navigate = useNavigate();

  if (!hasRole("ADMIN")) {
    navigate("/unauthorized", { replace: true });
    return null;
  }

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const { data } = await api.get<User[]>("/users");
      setUsers(data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }

  async function toggleActive(user: User) {
    try {
      await api.patch(`/users/${user.id}`, { isActive: !user.isActive });
      load();
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to update user");
    }
  }

  if (loading) return <div className="text-center py-20">Loading...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Users</h1>
        <p className="text-gray-500">Manage system users.</p>
      </div>

      {error && (
        <div className="p-3 rounded bg-red-50 text-red-700 text-sm border border-red-100">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl shadow border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-4 py-3 text-sm font-semibold text-gray-600">
                  Name
                </th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-600">
                  Email
                </th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-600">
                  Role
                </th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-600">
                  Status
                </th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-600 text-right">
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr
                  key={u.id}
                  className="border-b border-gray-100 hover:bg-gray-50"
                >
                  <td className="px-4 py-3 text-sm text-gray-900 font-medium">
                    {u.fullName}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-700">{u.email}</td>
                  <td className="px-4 py-3 text-sm text-gray-700 capitalize">
                    {u.role}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${u.isActive ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}
                    >
                      {u.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-right">
                    <button
                      onClick={() => toggleActive(u)}
                      className={`text-xs font-medium px-2 py-1 rounded border ${u.isActive ? "text-red-600 border-red-200 hover:bg-red-50" : "text-green-600 border-green-200 hover:bg-green-50"}`}
                    >
                      {u.isActive ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-gray-500"
                  >
                    No users.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
