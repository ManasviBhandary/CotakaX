import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { RootState } from './redux/store.ts';

// Pages
import Login from './pages/Login.tsx';
import Register from './pages/Register.tsx';
import Dashboard from './pages/Dashboard.tsx';
import Inventory from './pages/Inventory.tsx';
import Lifecycle from './pages/Lifecycle.tsx';
import EmployeePortal from './pages/EmployeePortal.tsx';
import Autopilot from './pages/Autopilot.tsx';
import SoftwareDistribution from './pages/SoftwareDistribution.tsx';
import Compliance from './pages/Compliance.tsx';
import Ticketing from './pages/Ticketing.tsx';
import Analytics from './pages/Analytics.tsx';
import AIAssistant from './pages/AIAssistant.tsx';

// Layout
import DashboardLayout from './layouts/DashboardLayout.tsx';

// Helper to protect routes
const ProtectedRoute = ({ children, allowedRoles }: { children: React.ReactNode, allowedRoles?: string[] }) => {
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.roleName)) {
    // If role doesn't have permission, redirect to their home portal
    if (user.roleName === 'Employee') {
      return <Navigate to="/employee-portal" replace />;
    }
    return <Navigate to="/" replace />;
  }

  return <DashboardLayout>{children}</DashboardLayout>;
};

// Helper for guest-only routes
const GuestRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  
  if (isAuthenticated && user) {
    if (user.roleName === 'Employee') {
      return <Navigate to="/employee-portal" replace />;
    }
    return <Navigate to="/" replace />;
  }
  
  return <>{children}</>;
};

export default function App() {
  const { user } = useSelector((state: RootState) => state.auth);

  return (
    <Routes>
      {/* Guest Authentication Routes */}
      <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
      <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />

      {/* Admin/Manager/Tech Main Dashboard */}
      <Route 
        path="/" 
        element={
          <ProtectedRoute allowedRoles={['Admin', 'IT Manager', 'Technician']}>
            <Dashboard />
          </ProtectedRoute>
        } 
      />

      {/* Device Management */}
      <Route 
        path="/inventory" 
        element={
          <ProtectedRoute allowedRoles={['Admin', 'IT Manager', 'Technician']}>
            <Inventory />
          </ProtectedRoute>
        } 
      />

      {/* Lifecycle Flow pipeline */}
      <Route 
        path="/lifecycle" 
        element={
          <ProtectedRoute allowedRoles={['Admin', 'IT Manager']}>
            <Lifecycle />
          </ProtectedRoute>
        } 
      />

      {/* Autopilot Registry */}
      <Route 
        path="/autopilot" 
        element={
          <ProtectedRoute allowedRoles={['Admin', 'IT Manager']}>
            <Autopilot />
          </ProtectedRoute>
        } 
      />

      {/* Software catalogs */}
      <Route 
        path="/software" 
        element={
          <ProtectedRoute allowedRoles={['Admin', 'IT Manager', 'Technician']}>
            <SoftwareDistribution />
          </ProtectedRoute>
        } 
      />

      {/* Compliance dashboard */}
      <Route 
        path="/compliance" 
        element={
          <ProtectedRoute allowedRoles={['Admin', 'IT Manager', 'Technician']}>
            <Compliance />
          </ProtectedRoute>
        } 
      />

      {/* Support Ticketing */}
      <Route 
        path="/ticketing" 
        element={
          <ProtectedRoute allowedRoles={['Admin', 'IT Manager', 'Technician']}>
            <Ticketing />
          </ProtectedRoute>
        } 
      />

      {/* Power BI & SQL Analytics */}
      <Route 
        path="/analytics" 
        element={
          <ProtectedRoute allowedRoles={['Admin', 'IT Manager']}>
            <Analytics />
          </ProtectedRoute>
        } 
      />

      {/* AIAssistant workspace */}
      <Route 
        path="/ai-assistant" 
        element={
          <ProtectedRoute allowedRoles={['Admin', 'IT Manager', 'Technician', 'Employee']}>
            <AIAssistant />
          </ProtectedRoute>
        } 
      />

      {/* Employee Workspace Portal */}
      <Route 
        path="/employee-portal" 
        element={
          <ProtectedRoute allowedRoles={['Employee', 'Admin', 'IT Manager']}>
            <EmployeePortal />
          </ProtectedRoute>
        } 
      />

      {/* Fallback route */}
      <Route path="*" element={<Navigate to={user?.roleName === 'Employee' ? '/employee-portal' : '/'} replace />} />
    </Routes>
  );
}
