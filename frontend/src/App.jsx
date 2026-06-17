import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import useAuthStore from './features/auth/store/authStore';
import Login from './features/auth/components/Login';
import Register from './features/auth/components/Register';
import JournalList from './features/journals/components/JournalList';
import JournalView from './features/journals/components/JournalView';
import Layout from './features/ui/layouts/Layout';
import ProtectedRoute from './features/auth/components/ProtectedRoute';

import PageView from './features/pages/components/PageView';
function App() {
  const { checkAuth, isAuthenticated } = useAuthStore();

  useEffect(() => {
    checkAuth();
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/journals" replace />} />
          <Route path="journals" element={<JournalList />} />
          <Route path="journals/:journalId" element={<JournalView />} />
          <Route path="journals/:journalId" element={<JournalView />} />
<Route path="journals/:journalId/pages/:pageId" element={<PageView />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;