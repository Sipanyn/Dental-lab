import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './shared/hooks/useAuth';
import { ProtectedRoute, RoleRoute } from './shared/components/RouteGuard';
import { Layout } from './shared/components/Layout';

// Public
import { Login } from './public/Login';
import { Register } from './public/Register';

// Dentist
import { DentistDashboard } from './dentist/Dashboard';
import { DentistOrders } from './dentist/Orders';

// Technician
import { TechnicianDashboard } from './technician/Dashboard';
import { TechnicianOrders } from './technician/Orders';

// Admin
import { AdminDashboard } from './admin/Dashboard';
import { AdminUsers } from './admin/Users';
import { AdminOrders } from './admin/Orders';

// Shared (all roles)
import { Portfolio } from './shared/components/Portfolio';
import { Messages } from './shared/components/Messages';

function Unauthorized() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center py-12 text-center">
      <h1 className="text-xl font-semibold text-gray-900">Unauthorized</h1>
      <p className="text-gray-500 mt-2">You do not have permission to view this page.</p>
    </div>
  );
}

export function App() {
  const { user, isLoading } = useAuth();

  if (isLoading) return null;

  const GuestRoute = ({ element }: { element: React.ReactElement }) => (
    <Route element={user ? <Navigate to="/dashboard" replace /> : element} />
  );

  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<GuestRoute element={<Login />} />} />
        <Route path="/register" element={<GuestRoute element={<Register />} />} />

        <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={user?.role === 'ADMIN' ? <AdminDashboard /> : user?.role === 'DENTIST' ? <DentistDashboard /> : <TechnicianDashboard />} />

          <Route path="dentist" element={<RoleRoute roles={['DENTIST', 'ADMIN']} />}>
            <Route path="orders" element={<DentistOrders />} />
          </Route>

          <Route path="technician" element={<RoleRoute roles={['TECHNICIAN', 'ADMIN']} />}>
            <Route path="orders" element={<TechnicianOrders />} />
          </Route>

          <Route path="admin" element={<RoleRoute roles={['ADMIN']} />}>
            <Route path="users" element={<AdminUsers />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="portfolio" element={<Portfolio admin />} />
          </Route>

          <Route path="portfolio" element={<Portfolio />} />
          <Route path="messages" element={<Messages />} />
          <Route path="unauthorized" element={<Unauthorized />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
