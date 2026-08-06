import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import AppHeader from './components/AppHeader';
import LoginPage from './pages/LoginPage';
import ClaimantHome from './pages/ClaimantHome';
import ClaimFormPage from './pages/ClaimFormPage';
import FinanceDashboard from './pages/FinanceDashboard';
import SettingsPage from './pages/SettingsPage';

function Protected({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="page"><div className="card">Loading…</div></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

function Shell({ children }) {
  return (
    <div className="app-shell">
      <AppHeader />
      {children}
    </div>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <Protected>
            <Shell>
              <ClaimantHome />
            </Shell>
          </Protected>
        }
      />
      <Route
        path="/claims/:id"
        element={
          <Protected>
            <Shell>
              <ClaimFormPage />
            </Shell>
          </Protected>
        }
      />
      <Route
        path="/finance"
        element={
          <Protected roles={['finance', 'approver']}>
            <Shell>
              <FinanceDashboard />
            </Shell>
          </Protected>
        }
      />
      <Route
        path="/settings"
        element={
          <Protected>
            <Shell>
              <SettingsPage />
            </Shell>
          </Protected>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
