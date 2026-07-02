import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useApp } from "./context/AppContext";

// Screens
import LoginScreen from "./components/LoginScreen";
import OwnerLoginScreen from "./components/OwnerLoginScreen";
import ClientLoginScreen from "./components/ClientLoginScreen";
import LogoutScreen from "./components/LogoutScreen";
import MainApp from "./components/MainApp";
import SuperAdminDashboard from "./components/SuperAdminDashboard";
import OwnerRequestPage from "./components/OwnerRequestPage";

// Minimal Loading Screen
const LoadingScreen = () => (
  <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0d1117', color: '#fff' }}>
    <div style={{ textAlign: 'center' }}>
      <div style={{ width: 40, height: 40, border: '3px solid #30363d', borderTop: '3px solid #2f81f7', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 16px' }} />
      <div style={{ fontSize: 14, fontWeight: 600 }}>QMEX Intelligence Initializing...</div>
    </div>
    <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
  </div>
);

export default function App() {
  const { currentUser, isLoading } = useApp();

  if (isLoading) return <LoadingScreen />;

  const isSuperAdmin = currentUser?.role === 'superadmin' || currentUser?.email === 'vishnurioqmex@gmail.com';

  return (
    <Routes>
      {/* Public Routes */}
      <Route
        path="/login"
        element={
          !currentUser
            ? <LoginScreen />
            : isSuperAdmin
              ? <Navigate to="/superadmin" replace />
              : <Navigate to="/dashboard" replace />
        }
      />
      <Route
        path="/owner-login"
        element={!currentUser ? <OwnerLoginScreen /> : <Navigate to="/dashboard" replace />}
      />
      <Route
        path="/client-login"
        element={!currentUser ? <ClientLoginScreen /> : <Navigate to="/dashboard" replace />}
      />
      <Route path="/owner-request" element={<OwnerRequestPage />} />
      <Route path="/logout" element={<LogoutScreen />} />

      {/* Super Admin Route — protected, only for superadmin role */}
      <Route
        path="/superadmin"
        element={
          isSuperAdmin
            ? <SuperAdminDashboard />
            : currentUser
              ? <Navigate to="/dashboard" replace />
              : <Navigate to="/login" replace />
        }
      />

      {/* Protected App Routes — redirect superadmin away from main app */}
      <Route
        path="/*"
        element={
          !currentUser
            ? <Navigate to="/login" replace />
            : isSuperAdmin
              ? <Navigate to="/superadmin" replace />
              : <MainApp />
        }
      />
    </Routes>
  );
}
