import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAdmin } from '../../contexts/AdminContext';

const PrivateAdminRoute = ({ children }) => {
  const { adminUser, shopOwnerData, loading } = useAdmin();

  // Show loading state while checking authentication
  if (loading) {
    return (
      <div className="container py-5">
        <div className="text-center">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-2">Verifying admin access...</p>
        </div>
      </div>
    );
  }

  // Redirect to admin login if not authenticated as admin
  if (!adminUser || !shopOwnerData) {
    return <Navigate to="/admin/login" replace />;
  }

  return children;
};

export default PrivateAdminRoute;