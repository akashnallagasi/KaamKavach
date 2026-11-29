import React, { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import api from './api';
import Landing from './pages/Landing';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Workers from './pages/Workers';
import WorkerProfile from './pages/WorkerProfile';
import Attendance from './pages/Attendance';
import Payments from './pages/Payments';
import VoiceAssistant from './pages/VoiceAssistant';
import { Reports, Settings } from './pages/ReportsAndSettings';

function ProtectedRoute({ user, children }) {
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('kaamkavach_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const token = localStorage.getItem('kaamkavach_token');
    if (token && !user) {
      api
        .get('/auth/me')
        .then((res) => {
          setUser(res.data.user);
          localStorage.setItem('kaamkavach_user', JSON.stringify(res.data.user));
        })
        .catch(() => {
          handleLogout();
        });
    }
  }, []);

  const handleAuthSuccess = (token, userData) => {
    localStorage.setItem('kaamkavach_token', token);
    localStorage.setItem('kaamkavach_user', JSON.stringify(userData));
    setUser(userData);
  };

  const handleUserUpdate = (userData) => {
    localStorage.setItem('kaamkavach_user', JSON.stringify(userData));
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('kaamkavach_token');
    localStorage.removeItem('kaamkavach_user');
    setUser(null);
  };

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            user ? <Navigate to="/dashboard" replace /> : <Landing onAuthSuccess={handleAuthSuccess} />
          }
        />
        <Route
          path="/login"
          element={
            user ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <Auth mode="login" onAuthSuccess={handleAuthSuccess} />
            )
          }
        />
        <Route
          path="/register"
          element={
            user ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <Auth mode="register" onAuthSuccess={handleAuthSuccess} />
            )
          }
        />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute user={user}>
              <Dashboard user={user} onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/workers"
          element={
            <ProtectedRoute user={user}>
              <Workers user={user} onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/workers/:id"
          element={
            <ProtectedRoute user={user}>
              <WorkerProfile user={user} onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/attendance"
          element={
            <ProtectedRoute user={user}>
              <Attendance user={user} onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/payments"
          element={
            <ProtectedRoute user={user}>
              <Payments user={user} onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/voice"
          element={
            <ProtectedRoute user={user}>
              <VoiceAssistant user={user} onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/reports"
          element={
            <ProtectedRoute user={user}>
              <Reports user={user} onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute user={user}>
              <Settings user={user} onUserUpdate={handleUserUpdate} onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
