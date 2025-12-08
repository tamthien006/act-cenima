import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';

export function PrivateRoute({ children }) {
  const { token, loading } = useAuth();

  if (loading) return null;
  if (!token) return <Navigate to="/login" replace />;

  return children;
}

export function AdminRoute({ children }) {
  const { user } = useAuth();

  if (!user || user.role !== 'admin') {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export function StaffRoute({ children }) {
  const { user } = useAuth();

  if (!user || (user.role !== 'staff' && user.role !== 'admin')) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
