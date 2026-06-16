import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import './App.css';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import AppLayout from './modules/common/AppLayout';
import ProtectedRoute from './modules/common/ProtectedRoute';
import { ToastProvider } from './modules/common/Toast';

// Lazy Loaded Pages
const Home = lazy(() => import('./modules/common/Home'));
const Login = lazy(() => import('./modules/common/Login'));
const Register = lazy(() => import('./modules/common/Register'));
const ForgotPassword = lazy(() => import('./modules/common/ForgotPassword'));
const AllProperties = lazy(() => import('./modules/user/renter/AllProperties'));
const PropertyDetail = lazy(() => import('./modules/user/renter/PropertyDetail'));
const RenterHome = lazy(() => import('./modules/user/renter/RenterHome'));
const OwnerHome = lazy(() => import('./modules/user/owner/OwnerHome'));
const AddProperty = lazy(() => import('./modules/user/owner/AddProperty'));
const OwnerAllProperties = lazy(() => import('./modules/user/owner/AllProperties'));
const OwnerAllBookings = lazy(() => import('./modules/user/owner/AllBookings'));
const AdminHome = lazy(() => import('./modules/admin/AdminHome'));
const AdminAllUsers = lazy(() => import('./modules/admin/AllUsers'));
const AdminAllProperty = lazy(() => import('./modules/admin/AllProperty'));
const AdminAllBookings = lazy(() => import('./modules/admin/AllBookings'));
const Chat = lazy(() => import('./modules/common/Chat'));

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <ToastProvider>
          <BrowserRouter>
            <Suspense fallback={
              <div className="skeleton-page" style={{ padding: '80px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', gap: '16px' }}>
                <div className="loading-spinner" style={{ width: '40px', height: '40px', border: '3px solid var(--line)', borderTopColor: 'var(--green)', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
                <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                <span style={{ color: 'var(--muted)', fontWeight: 'bold' }}>Loading HouseHunt...</span>
              </div>
            }>
              <Routes>
                <Route element={<AppLayout />}>
                  <Route path="/" element={<Home />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/properties" element={<AllProperties />} />
                  <Route path="/properties/:id" element={<PropertyDetail />} />

                  <Route path="/renter" element={<ProtectedRoute roles={['user']}><RenterHome /></ProtectedRoute>} />
                  <Route path="/renter/favorites" element={<ProtectedRoute roles={['user']}><RenterHome /></ProtectedRoute>} />

                  <Route path="/owner" element={<ProtectedRoute roles={['owner']}><OwnerHome /></ProtectedRoute>} />
                  <Route path="/owner/properties" element={<ProtectedRoute roles={['owner']}><OwnerAllProperties /></ProtectedRoute>} />
                  <Route path="/owner/add-property" element={<ProtectedRoute roles={['owner']}><AddProperty /></ProtectedRoute>} />
                  <Route path="/owner/bookings" element={<ProtectedRoute roles={['owner']}><OwnerAllBookings /></ProtectedRoute>} />

                  <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminHome /></ProtectedRoute>} />
                  <Route path="/admin/users" element={<ProtectedRoute roles={['admin']}><AdminAllUsers /></ProtectedRoute>} />
                  <Route path="/admin/properties" element={<ProtectedRoute roles={['admin']}><AdminAllProperty /></ProtectedRoute>} />
                  <Route path="/admin/bookings" element={<ProtectedRoute roles={['admin']}><AdminAllBookings /></ProtectedRoute>} />

                  <Route path="/chat" element={<ProtectedRoute roles={['user', 'owner', 'admin']}><Chat /></ProtectedRoute>} />

                  <Route path="/owner/dashboard" element={<Navigate to="/owner" replace />} />
                  <Route path="/admin/dashboard" element={<Navigate to="/admin" replace />} />
                  <Route path="/add-property" element={<Navigate to="/owner/add-property" replace />} />
                </Route>
              </Routes>
            </Suspense>
          </BrowserRouter>
        </ToastProvider>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;
