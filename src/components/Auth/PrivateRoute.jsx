import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useShop } from '../../contexts/ShopContext';
import { useAdmin } from '../../contexts/AdminContext';

const PrivateRoute = ({ children }) => {
  const { currentUser, loading: authLoading } = useAuth();
  const { shop, loading: shopLoading } = useShop();
  const { adminUser, shopOwnerData, loading: adminLoading } = useAdmin();
  const location = useLocation();

  // Show loading while auth or shop data is being fetched
  if (authLoading || shopLoading || adminLoading) {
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

  // If user is a shop owner, redirect them to admin dashboard instead of employee pages
  // BUT allow them to view receipts, customer history, create bills, view customers, and view bills
  const allowedForAdmin = location.pathname.startsWith('/receipt/') || 
                         location.pathname.startsWith('/customer-history/') ||
                         location.pathname === '/new-bill' ||
                         location.pathname === '/customers' ||
                         location.pathname === '/my-bills' ||
                         location.pathname === '/scan-qr';
  
  if (currentUser.role === 'shop_owner' && adminUser && shopOwnerData && !allowedForAdmin) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  // Don't redirect to shop setup if user is already on shop-related pages
  const shopPages = ['/join-shop', '/shop-details'];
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
    
    return <Navigate to="/join-shop" />;
  }

  return children;
};

export default PrivateRoute;