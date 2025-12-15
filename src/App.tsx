import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ConnectionProvider, useConnection } from './context/ConnectionContext';
import { Layout } from './components/Layout';
import { ConnectionSplash } from './components/ConnectionSplash';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Devices } from './pages/Devices';
import { Workflows } from './pages/Workflows';

function ConnectionGate({ children }: { children: React.ReactNode }) {
  const { status, error } = useConnection();

  if (status !== 'connected') {
    return <ConnectionSplash status={status} error={error} />;
  }

  return <>{children}</>;
}

// Routes that require user login (JWT auth)
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="text-gray-400">Loading...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  const { isAuthenticated } = useAuth();

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/" replace /> : <Login />}
      />
      {/* Operator view - full screen, machine token only */}
      <Route path="/" element={<Dashboard />} />
      {/* Admin/Tech views with sidebar - require user login */}
      <Route path="/admin" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Navigate to="/admin/devices" replace />} />
        <Route path="devices" element={<Devices />} />
        <Route path="workflows" element={<Workflows />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <ConnectionProvider>
        <ConnectionGate>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </ConnectionGate>
      </ConnectionProvider>
    </BrowserRouter>
  );
}

export default App;
