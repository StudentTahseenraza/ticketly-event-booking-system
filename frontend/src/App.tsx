import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ToastProvider } from './components/Toast';
import { btnPrimary } from './components/ui';
import { AdminPage } from './pages/AdminPage';
import { EventsPage } from './pages/EventsPage';
import { LoginPage } from './pages/LoginPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { SavedPage } from './pages/SavedPage';
import { ThemeProvider } from './theme/ThemeContext';
import { WishlistProvider } from './wishlist/WishlistContext';
import { RegisterPage } from './pages/RegisterPage';

function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-6xl" aria-hidden="true">🎭</p>
      <h1 className="text-2xl font-bold">Page not found</h1>
      <Link to="/" className={btnPrimary}>Back to events</Link>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <WishlistProvider>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
                  <Route index element={<EventsPage />} />
                  <Route path="saved" element={<SavedPage />} />
                  <Route path="bookings" element={<MyBookingsPage />} />
                  <Route
                    path="admin"
                    element={<ProtectedRoute adminOnly><AdminPage /></ProtectedRoute>}
                  />
                </Route>
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </WishlistProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
