import { Outlet, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export function Layout() {
  const { user, logout, hasRole } = useAuth();

  if (!user) return null;

  const isAdmin = hasRole('ADMIN');
  const isDentist = hasRole('DENTIST');
  const isTechnician = hasRole('TECHNICIAN');

  const handleLogout = () => {
    logout();
  };

  return (
    <div className="flex h-screen">
      <aside className="w-64 bg-slate-900 text-white hidden md:flex flex-col">
        <div className="p-6 flex items-center gap-2 border-b border-slate-800">
          <div className="w-8 h-8 bg-teal-500 rounded-lg flex items-center justify-center font-bold">DL</div>
          <span className="font-semibold text-lg">Dental Lab</span>
        </div>
        <nav className="p-4 space-y-1">
          <Link
            to="/dashboard"
            className={`flex items-center gap-3 px-3 py-2 rounded-lg transition ${isActive('/dashboard') ? 'bg-teal-600' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <span className="w-5">🏠</span> Dashboard
          </Link>
          {isDentist && (
            <Link
              to="/dentist/orders"
              className={`flex items-center gap-3 px-3 py-2 rounded-lg transition ${isActive('/dentist/orders') ? 'bg-teal-600' : 'text-slate-300 hover:bg-slate-800'}`}
            >
              <span className="w-5">📋</span> Orders
            </Link>
          )}
          {isTechnician && (
            <Link
              to="/technician/orders"
              className={`flex items-center gap-3 px-3 py-2 rounded-lg transition ${isActive('/technician/orders') ? 'bg-teal-600' : 'text-slate-300 hover:bg-slate-800'}`}
            >
              <span className="w-5">🔧</span> Orders
            </Link>
          )}
          {isAdmin && (
            <>
              <Link
                to="/admin/users"
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition ${isActive('/admin/users') ? 'bg-teal-600' : 'text-slate-300 hover:bg-slate-800'}`}
              >
                <span className="w-5">👥</span> Users
              </Link>
              <Link
                to="/admin/orders"
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition ${isActive('/admin/orders') ? 'bg-teal-600' : 'text-slate-300 hover:bg-slate-800'}`}
              >
                <span className="w-5">📦</span> All Orders
              </Link>
              <Link
                to="/admin/portfolio"
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition ${isActive('/admin/portfolio') ? 'bg-teal-600' : 'text-slate-300 hover:bg-slate-800'}`}
              >
                <span className="w-5">🖼️</span> Portfolio
              </Link>
            </>
          )}
          <Link
            to="/portfolio"
            className={`flex items-center gap-3 px-3 py-2 rounded-lg transition ${isActive('/portfolio') && !isActive('/admin/portfolio') ? 'bg-teal-600' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <span className="w-5">🖼️</span> Portfolio (Public)
          </Link>
          <Link
            to="/messages"
            className={`flex items-center gap-3 px-3 py-2 rounded-lg transition ${isActive('/messages') ? 'bg-teal-600' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <span className="w-5">💬</span> Messages
          </Link>
        </nav>
        <div className="mt-auto p-4 border-t border-slate-800">
          <button onClick={handleLogout} className="w-full px-3 py-2 text-left text-sm text-red-300 hover:bg-red-900/20 rounded-lg transition">
            Sign out
          </button>
          <div className="mt-2 text-xs text-slate-400 px-3">
            {user.fullName} <br />
            <span className="capitalize">{user.role}</span>
          </div>
        </div>
      </aside>

      <div className="md:hidden flex items-center justify-between px-4 py-3 bg-slate-900 text-white">
        <span className="font-semibold">Dental Lab</span>
        <button onClick={handleLogout} className="text-sm text-red-300">Sign out</button>
      </div>

      <main className="flex-1 overflow-y-auto bg-gray-50 p-6 md:p-8">
        <Outlet />
      </main>
    </div>
  );

  function isActive(path: string) {
    return window.location.pathname === path || window.location.pathname.startsWith(path + '/');
  }
}
