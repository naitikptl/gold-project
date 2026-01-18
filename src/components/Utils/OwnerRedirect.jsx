import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useAdmin } from '../../contexts/AdminContext';

const OwnerRedirect = ({ children }) => {
  const { currentUser } = useAuth();
  const { adminUser, shopOwnerData, loading } = useAdmin();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && currentUser) {
      // If user is a shop owner (has role 'shop_owner'), redirect to admin dashboard
      if (currentUser.role === 'shop_owner' && adminUser && shopOwnerData) {
        navigate('/admin/dashboard', { replace: true });
      }
    }
  }, [currentUser, adminUser, shopOwnerData, loading, navigate]);

  // If loading, show loading state
  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{height: '50vh'}}>
        <div className="spinner-border text-warning" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  // If user is a shop owner, don't render children (they will be redirected)
  if (currentUser && currentUser.role === 'shop_owner' && adminUser && shopOwnerData) {
    return null;
  }

  // For employees and regular users, render the children
  return children;
};

export default OwnerRedirect;