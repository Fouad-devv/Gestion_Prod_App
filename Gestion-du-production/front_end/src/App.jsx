import { Routes, Route, Navigate } from 'react-router-dom';
import { useKeycloak } from '@react-keycloak/web';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Public } from './pages/public/public';
import AppShell from './Config/AppShell';

function App() {
  const { initialized } = useKeycloak();

  return (
    <Routes>
      <Route path="/" element={<Public />} />
      <Route
        path="/home"
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        {/* nested routes */}
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path=":pageId" element={<AppShell />} />
      </Route>
    </Routes>
  );
}

export default App;