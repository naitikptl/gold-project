import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useShop } from '../../contexts/ShopContext';

const PrivateRoute = ({ children }) => {
  const { currentUser, loading: authLoading } = useAuth();
  const { shop, loading: shopLoading } = useShop();
  const location = useLocation();

  // Show loading while auth or shop data is being fetched
  if (authLoading || shopLoading) {
    return (
      <div className="container mt-5 text-center">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="mt-2">Loading...</p>
      </div>
    );
  }

  // Redirect to login if not authenticated
  if (!currentUser) {
    return <Navigate to="/login" />;
  }

  // Don't redirect to shop setup if user is already on shop-related pages
  const shopPages = ['/shop-setup', '/shop-selection', '/join-shop', '/shop-details'];
  if (shopPages.includes(location.pathname)) {
    return children;
  }

  // Redirect to shop selection only if user has no shop and is trying to access features that require a shop
  const requiresShop = ['/new-bill', '/my-bills', '/customers', '/dashboard'].includes(location.pathname) || 
                      location.pathname.startsWith('/receipt/') || 
                      location.pathname.startsWith('/customer-history/');
  
  if (!shop && requiresShop) {
    // Check if user came from employee login flow
    const fromEmployeeLogin = location.state?.from === '/employee-login' || 
                             sessionStorage.getItem('employeeFlow') === 'true';
    
    if (fromEmployeeLogin) {
      // Remove the session flag and redirect to join-shop
      sessionStorage.removeItem('employeeFlow');
      return <Navigate to="/join-shop" />;
    }
    
    return <Navigate to="/shop-selection" />;
  }

  return children;
};

export default PrivateRoute;