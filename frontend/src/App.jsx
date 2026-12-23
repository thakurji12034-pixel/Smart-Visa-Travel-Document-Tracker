import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AuthPage from './pages/AuthPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import DocumentsPage from './pages/DocumentsPage.jsx';
import DocumentFormPage from './pages/DocumentFormPage.jsx';
import RemindersPage from './pages/RemindersPage.jsx';
import TravelHistoryPage from './pages/TravelHistoryPage.jsx';
import ChecklistsPage from './pages/ChecklistsPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import PrivacyPage from './pages/PrivacyPage.jsx';
import AdminPanelPage from './pages/AdminPanelPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <div className="min-h-screen flex flex-col bg-slate-50">
            <Navbar />
            <main className="flex-1 flex flex-col">
              <Routes>
                <Route path="/" element={<Navigate to="/login" replace />} />
                <Route path="/login" element={<AuthPage />} />
                <Route path="/register" element={<AuthPage />} />
                <Route path="/admin/login" element={<AuthPage adminPortal />} />
                <Route path="/checklists" element={<ChecklistsPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />

                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['traveller']}>
                      <DashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/documents"
                  element={
                    <ProtectedRoute allowedRoles={['traveller']}>
                      <DocumentsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/documents/new"
                  element={
                    <ProtectedRoute allowedRoles={['traveller']}>
                      <DocumentFormPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/documents/:type/:id/edit"
                  element={
                    <ProtectedRoute allowedRoles={['traveller']}>
                      <DocumentFormPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/reminders"
                  element={
                    <ProtectedRoute allowedRoles={['traveller']}>
                      <RemindersPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/trips"
                  element={
                    <ProtectedRoute allowedRoles={['traveller']}>
                      <TravelHistoryPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute allowedRoles={['traveller']}>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminPanelPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<Navigate to="/login" replace />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
