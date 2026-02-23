import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import DutyPassRegistration from './pages/DutyPassRegistration';
import DutyPassList from './pages/DutyPassList';
import DutyPassPrint from './pages/DutyPassPrint';
import VehiclePassRegistration from './pages/VehiclePassRegistration';
import VehiclePassList from './pages/VehiclePassList';
import VehiclePassPrint from './pages/VehiclePassPrint';
import ChildrenTags from './pages/ChildrenTags';
import ChildrenTagScan from './pages/ChildrenTagScan';
import ChildrenTagPrint from './pages/ChildrenTagPrint';
import Departments from './pages/Departments';
import DutyPoints from './pages/DutyPoints';
import PassSettings from './pages/PassSettings';
import Users from './pages/Users';
import Reports from './pages/Reports';

function ProtectedRoute({ children, adminOnly = false }: { children: React.ReactNode; adminOnly?: boolean }) {
  const { isAuthenticated, isAdmin } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" />;
  if (adminOnly && !isAdmin) return <Navigate to="/" />;
  return <>{children}</>;
}

export default function App() {
  const { isAuthenticated } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={isAuthenticated ? <Navigate to="/" /> : <Login />} />
      <Route path="/duty-pass/register" element={<DutyPassRegistration />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="duty-pass" element={<DutyPassList />} />
        <Route path="duty-pass/:id/print" element={<DutyPassPrint />} />
        <Route path="vehicle-pass" element={<VehiclePassList />} />
        <Route path="vehicle-pass/register" element={<VehiclePassRegistration />} />
        <Route path="vehicle-pass/:id/print" element={<VehiclePassPrint />} />
        <Route path="children-tags" element={<ChildrenTags />} />
        <Route path="children-tags/scan" element={<ChildrenTagScan />} />
        <Route path="children-tags/print" element={<ChildrenTagPrint />} />
        <Route
          path="departments"
          element={
            <ProtectedRoute adminOnly>
              <Departments />
            </ProtectedRoute>
          }
        />
        <Route
          path="duty-points"
          element={
            <ProtectedRoute adminOnly>
              <DutyPoints />
            </ProtectedRoute>
          }
        />
        <Route
          path="pass-settings"
          element={
            <ProtectedRoute adminOnly>
              <PassSettings />
            </ProtectedRoute>
          }
        />
        <Route
          path="users"
          element={
            <ProtectedRoute adminOnly>
              <Users />
            </ProtectedRoute>
          }
        />
        <Route
          path="reports"
          element={
            <ProtectedRoute adminOnly>
              <Reports />
            </ProtectedRoute>
          }
        />
      </Route>
    </Routes>
  );
}
