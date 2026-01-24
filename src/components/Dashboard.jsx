import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useShop } from '../contexts/ShopContext';
import { getBillsByShop } from '../services/billService';
import { getAllCustomers } from '../services/customerService';
import AdminGoldRates from './Admin/AdminGoldRates';

const Dashboard = () => {
  const { currentUser } = useAuth();
  const { shop, shopId, loading: shopLoading, userRole, permissions, refreshShopData } = useShop();
  const [stats, setStats] = useState({
    totalBills: 0,
    totalCustomers: 0,
    totalRevenue: 0,
    recentBills: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        console.log('Dashboard: Starting fetchDashboardData');
        console.log('Dashboard: shopId =', shopId);
        console.log('Dashboard: currentUser =', currentUser?.uid);
        console.log('Dashboard: userRole =', userRole);
        console.log('Dashboard: permissions =', permissions);
        
        setLoading(true);
        
        if (!shopId) {
          console.log('No shop ID available for dashboard');
          setStats({
            totalBills: 0,
            totalCustomers: 0,
            totalRevenue: 0,
            recentBills: []
          });
          setLoading(false);
          return;
        }
        
        console.log('Dashboard: About to fetch bills with shopId:', shopId);
        // Fetch bills by shop
        const bills = await getBillsByShop(shopId);
        console.log('Dashboard: Bills fetched successfully:', bills.length);
        
        console.log('Dashboard: About to fetch customers with shopId:', shopId);
        // Fetch customers by shop
        const customers = await getAllCustomers(shopId);
        console.log('Dashboard: Customers fetched successfully:', customers.length);
        
        // Calculate statistics
        const totalRevenue = (bills || []).reduce((sum, bill) => {
          return sum + (bill.totalPrice || 0);
        }, 0);
        
        // Get recent bills (last 5)
        const recentBills = (bills || [])
          .sort((a, b) => {
            // Handle different date formats from backend
            let aTime, bTime;
            
            if (a.createdAt?.toDate) {
              aTime = a.createdAt.toDate();
            } else if (a.created_at) {
              aTime = new Date(a.created_at);
            } else if (a.date) {
              aTime = new Date(a.date);
            } else {
              aTime = new Date(0);
            }
            
            if (b.createdAt?.toDate) {
              bTime = b.createdAt.toDate();
            } else if (b.created_at) {
              bTime = new Date(b.created_at);
            } else if (b.date) {
              bTime = new Date(b.date);
            } else {
              bTime = new Date(0);
            }
            
            return bTime - aTime;
          })
          .slice(0, 5);
        
        setStats({
          totalBills: (bills || []).length,
          totalCustomers: (customers || []).length,
          totalRevenue,
          recentBills
        });
        console.log('Dashboard: Stats set successfully');
      } catch (error) {
        console.error('Dashboard: Error fetching dashboard data:', error);
        console.error('Dashboard: Error stack:', error.stack);
        // Set default stats on error
        setStats({
          totalBills: 0,
          totalCustomers: 0,
          totalRevenue: 0,
          recentBills: []
        });
      } finally {
        setLoading(false);
      }
    };

    if (currentUser && !shopLoading) {
      if (shopId) {
        fetchDashboardData();
      } else {
        // User is logged in but has no shop
        setLoading(false);
      }
    }
  }, [currentUser, shopId, shopLoading]);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const formatDate = (dateValue) => {
    if (!dateValue) return '';
    
    // Handle Firebase timestamp
    if (dateValue.toDate && typeof dateValue.toDate === 'function') {
      return dateValue.toDate().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    }
    
    // Handle ISO string or regular date string
    const date = new Date(dateValue);
    if (!isNaN(date.getTime())) {
      return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    }
    
    return '';
  };

  // Helper function to check if user has permission
  const hasPermission = (permission) => {
    if (userRole === 'owner') return true;
    if (userRole === 'employee' && permissions && permissions.length > 0) {
      return permissions.includes(permission) || permissions.includes('all');
    }
    return false;
  };

  // Helper function to get available actions based on permissions
  const getAvailableActions = () => {
    const actions = [];
    
    if (hasPermission('create_bills')) {
      actions.push({
        to: '/new-bill',
        icon: 'fas fa-plus',
        label: 'New Bill',
        variant: 'dark'
      });
    }
    
    if (hasPermission('view_customers')) {
      actions.push({
        to: '/customers',
        icon: 'fas fa-users',
        label: 'Customers',
        variant: 'outline-dark'
      });
    }
    
    if (hasPermission('view_bills')) {
      actions.push({
        to: '/my-bills',
        icon: 'fas fa-receipt',
        label: 'All Bills',
        variant: 'outline-dark'
      });
    }
    
    if (hasPermission('scan_qr')) {
      actions.push({
        to: '/scan-qr',
        icon: 'fas fa-qrcode',
        label: 'Scan QR',
        variant: 'outline-dark'
      });
    }
    
    return actions;
  };

  if (loading || shopLoading) {
    return (
      <div className="container py-5">
        <div className="text-center">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-2">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  // Show message if no shop is set up (only for owners)
  if (!shopId) {
    if (userRole === 'owner') {
      return (
        <div className="container py-5">
          <div className="text-center">
            <div className="alert alert-warning">
              <h4>Shop Setup Required</h4>
              <p>Please set up your shop to access the dashboard and start managing your business.</p>
            </div>
          </div>
        </div>
      );
    } else {
      // Employee without shop - this shouldn't happen but handle gracefully
      return (
        <div className="container py-5">
          <div className="text-center">
            <div className="alert alert-info">
              <h4>No Shop Access</h4>
              <p>You don't have access to any shop. Please contact your shop owner for an employee token.</p>
              <Link to="/join-shop" className="btn btn-primary">
                Join Shop with Token
              </Link>
            </div>
          </div>
        </div>
      );
    }
  }

  return (
    <div className="dashboard-page bg-light" style={{minHeight: 'calc(100vh - 75px)'}}>
      <div className="container py-2 py-md-4">
        {/* Welcome Header */}
        <div className="row mb-3 mb-md-4">
          <div className="col">
            <div className="card shadow-sm border-0" style={{background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'}}>
              <div className="card-body text-white py-3 py-md-4">
                <div className="row align-items-center">
                  <div className="col-12 col-md-8">
                    <h2 className="fw-bold mb-2 responsive-heading" style={{fontSize: 'clamp(1.5rem, 4vw, 2.5rem)'}}>
                      <i className="fas fa-tachometer-alt me-2"></i>
                      {userRole === 'owner' ? 'Business Dashboard' : 'Employee Dashboard'}
                    </h2>
                    <p className="mb-0 opacity-75 responsive-text">
                      {userRole === 'owner' 
                        ? "Welcome back! Here's an overview of your gold shop performance." 
                        : `Welcome back! You have access as an employee to ${shop?.name || 'this shop'}.`
                      }
                    </p>
                  </div>
                  <div className="col-md-4 text-end d-none d-md-block">
                    <i className="fas fa-chart-line fa-3x opacity-50"></i>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

      {/* Debug Info for Development - Employee */}
      {userRole === 'employee' && (
        <div className="row mb-3 mb-md-4">
          <div className="col-12">
            <div className="card border-info">
              <div className="card-body p-3">
                <h6 className="card-title text-info">
                  <i className="fas fa-bug me-2"></i>
                  Debug Information (Development Mode)
                </h6>
                <div className="row g-2">
                  <div className="col-12 col-lg-4">
                    <small className="responsive-text"><strong>User Role:</strong> {userRole}</small><br/>
                    <small className="responsive-text"><strong>Shop ID:</strong> {shopId}</small><br/>
                    <small className="responsive-text"><strong>Shop Name:</strong> {shop?.name}</small>
                  </div>
                  <div className="col-12 col-lg-4">
                    <small className="responsive-text"><strong>Permissions Array:</strong> [{permissions?.map(p => `"${p}"`).join(', ') || 'None'}]</small><br/>
                    <small className="responsive-text"><strong>Total Permissions:</strong> {permissions?.length || 0}</small><br/>
                    <small className="responsive-text"><strong>Has create_bills:</strong> {hasPermission('create_bills') ? 'Yes' : 'No'}</small>
                  </div>
                  <div className="col-12 col-lg-4">
                    <small className="responsive-text"><strong>Available Actions:</strong> {getAvailableActions().length}</small><br/>
                    <small className="responsive-text"><strong>Shop Owner ID:</strong> {shop?.ownerId}</small><br/>
                    <small className="responsive-text"><strong>Current User ID:</strong> {currentUser?.uid}</small>
                  </div>
                </div>
                <div className="mt-3 d-flex flex-column flex-md-row align-items-start align-items-md-center gap-2">
                  <button 
                    className="btn btn-sm btn-outline-info"
                    onClick={() => refreshShopData()}
                  >
                    <i className="fas fa-sync-alt me-1"></i>
                    Refresh Permissions
                  </button>
                  <small className="text-muted">Click if permissions were recently updated by your shop owner</small>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="row mb-3 mb-md-4">
        <div className="col">
          <div className="card shadow-sm">
            <div className="card-body p-3 p-md-4">
              <h5 className="card-title mb-3">
                <i className="fas fa-bolt text-warning me-2"></i>
                Quick Actions
                {userRole === 'employee' && (
                  <span className="badge bg-info ms-2">Employee Access</span>
                )}
              </h5>
              <div className="row g-2 g-md-3">
                {getAvailableActions().map((action, index) => (
                  <div key={index} className="col-6 col-sm-4 col-lg-3">
                    <Link to={action.to} className={`btn btn-${action.variant} w-100 d-flex flex-column align-items-center py-2 py-md-3`}>
                      <i className={`${action.icon} mb-1`} style={{fontSize: '1.2rem'}}></i>
                      <span className="responsive-text" style={{fontSize: 'clamp(0.7rem, 2vw, 0.9rem)'}}>{action.label}</span>
                    </Link>
                  </div>
                ))}
                {getAvailableActions().length === 0 && userRole === 'employee' && (
                  <div className="col-12">
                    <div className="alert alert-warning mb-0">
                      <i className="fas fa-exclamation-triangle me-2"></i>
                      <strong>No permissions assigned yet.</strong><br/>
                      <span className="responsive-text">Contact your shop owner ({shop?.ownerEmail || 'shop owner'}) to assign permissions to your account.</span>
                      <br/><small className="text-muted">Current permissions: {permissions?.length > 0 ? permissions.join(', ') : 'None'}</small>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      {hasPermission('view_analytics') && (
        <div className="row mb-3 mb-md-4 dashboard-stats">
          <div className="col-6 col-lg-3 mb-3">
            <div className="card text-white shadow-sm" style={{background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'}}>
              <div className="card-body p-3">
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <h3 className="card-title mb-1" style={{fontSize: 'clamp(1.2rem, 3vw, 2rem)'}}>{stats.totalBills}</h3>
                    <p className="card-text mb-0 responsive-text">Total Bills</p>
                  </div>
                  <i className="fas fa-receipt fa-2x opacity-75 responsive-hide-mobile"></i>
                </div>
              </div>
            </div>
          </div>
          
          <div className="col-6 col-lg-3 mb-3">
            <div className="card text-white shadow-sm" style={{background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)'}}>
              <div className="card-body p-3">
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <h3 className="card-title mb-1" style={{fontSize: 'clamp(1.2rem, 3vw, 2rem)'}}>{stats.totalCustomers}</h3>
                    <p className="card-text mb-0 responsive-text">Customers</p>
                  </div>
                  <i className="fas fa-users fa-2x opacity-75 responsive-hide-mobile"></i>
                </div>
              </div>
            </div>
          </div>
          
          <div className="col-6 col-lg-3 mb-3">
            <div className="card text-white shadow-sm" style={{background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)'}}>
              <div className="card-body p-3">
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <h3 className="card-title mb-1" style={{fontSize: 'clamp(0.8rem, 2.5vw, 1.5rem)'}}>{formatCurrency(stats.totalRevenue)}</h3>
                    <p className="card-text mb-0 responsive-text">Total Revenue</p>
                  </div>
                  <i className="fas fa-chart-line fa-2x opacity-75 responsive-hide-mobile"></i>
                </div>
              </div>
            </div>
          </div>
          
          <div className="col-6 col-lg-3 mb-3">
            <div className="card text-white shadow-sm" style={{background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)'}}>
              <div className="card-body p-3">
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <h3 className="card-title mb-1" style={{fontSize: 'clamp(0.7rem, 2vw, 1.2rem)'}}>
                      {stats.recentBills.length > 0 
                        ? formatDate(stats.recentBills[0].created_at || stats.recentBills[0].createdAt || stats.recentBills[0].date)
                        : 'No bills'
                      }
                    </h3>
                    <p className="card-text mb-0 responsive-text">Last Bill</p>
                  </div>
                  <i className="fas fa-calendar fa-2x opacity-75 responsive-hide-mobile"></i>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recent Bills */}
      <div className="row">
        {hasPermission('view_bills') && (
          <div className="col-lg-8">
            <div className="card shadow-sm">
              <div className="card-header d-flex justify-content-between align-items-center">
                <h5 className="mb-0">
                  <i className="fas fa-history text-primary me-2"></i>
                  Recent Bills
                </h5>
                {hasPermission('view_bills') && (
                  <Link to="/my-bills" className="btn btn-sm btn-outline-dark">
                    View All
                  </Link>
                )}
              </div>
              <div className="card-body">
                {stats.recentBills.length === 0 ? (
                  <div className="text-center py-4">
                    <i className="fas fa-receipt text-muted mb-3" style={{fontSize: '3rem'}}></i>
                    <p className="text-muted mb-3">No bills created yet</p>
                    {hasPermission('create_bills') && (
                      <Link to="/new-bill" className="btn btn-dark">
                        Create Your First Bill
                      </Link>
                    )}
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-hover">
                      <thead>
                        <tr>
                          <th>Bill ID</th>
                          <th>Customer</th>
                          <th>Date</th>
                          <th>Items</th>
                          <th>Total</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stats.recentBills.map((bill) => (
                          <tr key={bill.id}>
                            <td>
                              <span className="badge bg-primary">
                                #{bill.billNumber || bill.id.slice(-6)}
                              </span>
                            </td>
                            <td>
                              <div>
                                <strong>{bill.customerName}</strong>
                                <br />
                                <small className="text-muted">{bill.customerPhone}</small>
                              </div>
                            </td>
                            <td>{formatDate(bill.created_at || bill.createdAt || bill.date)}</td>
                            <td>
                              <span className="badge bg-secondary">
                                {bill.itemCount || (bill.goldItems || []).length || 0} items
                              </span>
                            </td>
                            <td>
                              <strong>
                                {formatCurrency(bill.totalPrice || 0)}
                              </strong>
                            </td>
                            <td>
                              <Link 
                                to={`/receipt/${bill.id}`} 
                                className="btn btn-sm btn-outline-dark"
                              >
                                <i className="fas fa-eye me-1"></i>
                                View
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
        
        {/* Gold Rates Widget - only for users with permission */}
        {hasPermission('view_gold_rates') && (
          <div className={`${hasPermission('view_bills') ? 'col-lg-4' : 'col-lg-12'}`}>
            <AdminGoldRates />
          </div>
        )}
        
        {/* Employee Info Card - show if employee has limited permissions */}
        {userRole === 'employee' && !hasPermission('view_bills') && !hasPermission('view_gold_rates') && (
          <div className="col-lg-12">
            <div className="card shadow-sm">
              <div className="card-body text-center py-5">
                <i className="fas fa-user-tie text-success mb-3" style={{fontSize: '4rem'}}></i>
                <h3 className="text-muted">Welcome, Employee!</h3>
                <p className="text-muted mb-4">
                  You have successfully joined <strong>{shop?.name}</strong>. 
                  Use the Quick Actions above to access the features you've been granted permission for.
                </p>
                {getAvailableActions().length === 0 && (
                  <div className="alert alert-info">
                    <i className="fas fa-info-circle me-2"></i>
                    No permissions have been granted yet. Please contact your shop owner to assign permissions to your account.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
    </div>
  );
};

export default Dashboard;
