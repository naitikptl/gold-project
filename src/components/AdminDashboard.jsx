import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAdmin } from '../contexts/AdminContext';

const AdminDashboard = () => {
  const { shopOwnerData, getShopAnalytics, adminLogout } = useAdmin();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    const loadAnalytics = async () => {
      try {
        const data = await getShopAnalytics();
        setAnalytics(data);
      } catch (error) {
        console.error('Error loading analytics:', error);
      } finally {
        setLoading(false);
      }
    };

    loadAnalytics();
  }, []);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="container py-5">
        <div className="text-center">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-2">Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-light" style={{minHeight: 'calc(100vh - 75px)'}}>
      {/* Admin Header */}
      <nav className="navbar navbar-dark bg-dark shadow-sm">
        <div className="container">
          <span className="navbar-brand mb-0 h1">
            <i className="fas fa-shield-alt me-2"></i>
            {shopOwnerData?.shopName} - Admin Panel
          </span>
          <div className="d-flex align-items-center">
            <span className="text-light me-3">
              <i className="fas fa-user me-1"></i>
              {shopOwnerData?.ownerName}
            </span>
            <button 
              onClick={adminLogout}
              className="btn btn-outline-light btn-sm"
            >
              <i className="fas fa-sign-out-alt me-1"></i>
              Logout
            </button>
          </div>
        </div>
      </nav>

      <div className="container py-4">
        {/* Welcome Section */}
        <div className="row mb-4">
          <div className="col">
            <div className="card bg-primary text-white">
              <div className="card-body">
                <div className="row align-items-center">
                  <div className="col-md-8">
                    <h4 className="mb-2">Welcome back, {shopOwnerData?.ownerName}!</h4>
                    <p className="mb-0 opacity-75">
                      Manage your shop operations and monitor business performance
                    </p>
                  </div>
                  <div className="col-md-4 text-end d-none d-md-block">
                    <i className="fas fa-crown fa-3x opacity-50"></i>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        {analytics && (
          <div className="row mb-4">
            <div className="col-md-3 mb-3">
              <div className="card h-100 border-0 shadow-sm">
                <div className="card-body text-center">
                  <div className="text-primary mb-2">
                    <i className="fas fa-rupee-sign fa-2x"></i>
                  </div>
                  <h5 className="text-success mb-1">{formatCurrency(analytics.totalRevenue)}</h5>
                  <small className="text-muted">Total Revenue</small>
                </div>
              </div>
            </div>
            <div className="col-md-3 mb-3">
              <div className="card h-100 border-0 shadow-sm">
                <div className="card-body text-center">
                  <div className="text-warning mb-2">
                    <i className="fas fa-weight fa-2x"></i>
                  </div>
                  <h5 className="text-warning mb-1">{analytics.totalWeight.toFixed(2)}g</h5>
                  <small className="text-muted">Total Gold Sold</small>
                </div>
              </div>
            </div>
            <div className="col-md-3 mb-3">
              <div className="card h-100 border-0 shadow-sm">
                <div className="card-body text-center">
                  <div className="text-info mb-2">
                    <i className="fas fa-receipt fa-2x"></i>
                  </div>
                  <h5 className="text-info mb-1">{analytics.totalBills}</h5>
                  <small className="text-muted">Total Bills</small>
                </div>
              </div>
            </div>
            <div className="col-md-3 mb-3">
              <div className="card h-100 border-0 shadow-sm">
                <div className="card-body text-center">
                  <div className="text-purple mb-2">
                    <i className="fas fa-users fa-2x"></i>
                  </div>
                  <h5 className="text-purple mb-1">{analytics.totalCustomers}</h5>
                  <small className="text-muted">Total Customers</small>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <ul className="nav nav-tabs mb-4" role="tablist">
          <li className="nav-item" role="presentation">
            <button 
              className={`nav-link ${activeTab === 'overview' ? 'active' : ''}`}
              onClick={() => setActiveTab('overview')}
            >
              <i className="fas fa-chart-bar me-2"></i>Overview
            </button>
          </li>
          <li className="nav-item" role="presentation">
            <button 
              className={`nav-link ${activeTab === 'employees' ? 'active' : ''}`}
              onClick={() => setActiveTab('employees')}
            >
              <i className="fas fa-users me-2"></i>Employee Management
            </button>
          </li>
          <li className="nav-item" role="presentation">
            <button 
              className={`nav-link ${activeTab === 'settings' ? 'active' : ''}`}
              onClick={() => setActiveTab('settings')}
            >
              <i className="fas fa-cog me-2"></i>Shop Settings
            </button>
          </li>
        </ul>

        {/* Tab Content */}
        <div className="tab-content">
          {/* Overview Tab */}
          {activeTab === 'overview' && analytics && (
            <div className="row">
              <div className="col-md-8">
                <div className="card">
                  <div className="card-header">
                    <h5 className="mb-0">
                      <i className="fas fa-clock me-2"></i>Recent Bills
                    </h5>
                  </div>
                  <div className="card-body">
                    {analytics.recentBills.length > 0 ? (
                      <div className="table-responsive">
                        <table className="table table-hover">
                          <thead>
                            <tr>
                              <th>Bill #</th>
                              <th>Customer</th>
                              <th>Amount</th>
                              <th>Date</th>
                            </tr>
                          </thead>
                          <tbody>
                            {analytics.recentBills.map((bill) => (
                              <tr key={bill.id}>
                                <td>
                                  <strong>{bill.billNumber}</strong>
                                </td>
                                <td>{bill.customerName}</td>
                                <td className="text-success">
                                  {formatCurrency(bill.totalPrice)}
                                </td>
                                <td>
                                  {bill.createdAt?.toDate?.()?.toLocaleDateString('en-IN') || 
                                   new Date(bill.date).toLocaleDateString('en-IN')}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="text-center py-4">
                        <i className="fas fa-receipt text-muted fa-3x mb-3"></i>
                        <h6 className="text-muted">No recent bills</h6>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <div className="col-md-4">
                <div className="card mb-3">
                  <div className="card-header">
                    <h6 className="mb-0">
                      <i className="fas fa-chart-line me-2"></i>Weekly Performance
                    </h6>
                  </div>
                  <div className="card-body text-center">
                    <h4 className="text-success">{formatCurrency(analytics.weeklyRevenue)}</h4>
                    <p className="text-muted small mb-0">Revenue (Last 7 days)</p>
                  </div>
                </div>
                
                <div className="card">
                  <div className="card-header">
                    <h6 className="mb-0">
                      <i className="fas fa-users me-2"></i>Active Employees
                    </h6>
                  </div>
                  <div className="card-body text-center">
                    <h4 className="text-info">{analytics.activeEmployees}</h4>
                    <p className="text-muted small mb-0">Currently Active</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Employee Management Tab */}
          {activeTab === 'employees' && (
            <div className="row">
              <div className="col-md-8">
                <div className="card">
                  <div className="card-header d-flex justify-content-between align-items-center">
                    <h5 className="mb-0">Employee Tokens</h5>
                    <Link to="/admin/create-employee" className="btn btn-primary btn-sm">
                      <i className="fas fa-plus me-1"></i>Create Token
                    </Link>
                  </div>
                  <div className="card-body">
                    {shopOwnerData?.employeeTokens?.length > 0 ? (
                      <div className="table-responsive">
                        <table className="table">
                          <thead>
                            <tr>
                              <th>Token</th>
                              <th>Employee Name</th>
                              <th>Permissions</th>
                              <th>Status</th>
                              <th>Created</th>
                              <th>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {shopOwnerData.employeeTokens.map((token, index) => (
                              <tr key={index}>
                                <td>
                                  <code className="bg-light px-2 py-1 rounded">
                                    {token.token}
                                  </code>
                                </td>
                                <td>{token.employeeName}</td>
                                <td>
                                  <div className="d-flex flex-wrap gap-1">
                                    {(token.permissions || []).map(permission => (
                                      <span key={permission} className="badge bg-info">
                                        {permission.replace('_', ' ')}
                                      </span>
                                    ))}
                                    {(!token.permissions || token.permissions.length === 0) && (
                                      <span className="text-muted small">No permissions</span>
                                    )}
                                  </div>
                                </td>
                                <td>
                                  {token.isActive ? (
                                    <span className="badge bg-success">Active</span>
                                  ) : (
                                    <span className="badge bg-danger">Revoked</span>
                                  )}
                                </td>
                                <td>
                                  {token.createdAt?.toDate?.()?.toLocaleDateString('en-IN') || 'N/A'}
                                </td>
                                <td>
                                  {token.isActive && (
                                    <button className="btn btn-danger btn-sm">
                                      <i className="fas fa-ban me-1"></i>Revoke
                                    </button>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="text-center py-4">
                        <i className="fas fa-user-plus text-muted fa-3x mb-3"></i>
                        <h6 className="text-muted">No employee tokens created</h6>
                        <p className="text-muted">Create tokens for your employees to access the system</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <div className="col-md-4">
                <div className="card">
                  <div className="card-header">
                    <h6 className="mb-0">Shop Code</h6>
                  </div>
                  <div className="card-body text-center">
                    <h3 className="text-primary mb-3">{shopOwnerData?.shopCode}</h3>
                    <p className="text-muted small">
                      Share this code with employees for account creation
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Settings Tab */}
          {activeTab === 'settings' && (
            <div className="row">
              <div className="col-md-8">
                <div className="card">
                  <div className="card-header">
                    <h5 className="mb-0">Shop Information</h5>
                  </div>
                  <div className="card-body">
                    <div className="row mb-3">
                      <div className="col-sm-4">
                        <strong>Shop Name:</strong>
                      </div>
                      <div className="col-sm-8">
                        {shopOwnerData?.shopName}
                      </div>
                    </div>
                    <div className="row mb-3">
                      <div className="col-sm-4">
                        <strong>Owner Name:</strong>
                      </div>
                      <div className="col-sm-8">
                        {shopOwnerData?.ownerName}
                      </div>
                    </div>
                    <div className="row mb-3">
                      <div className="col-sm-4">
                        <strong>Email:</strong>
                      </div>
                      <div className="col-sm-8">
                        {shopOwnerData?.email}
                      </div>
                    </div>
                    <div className="row mb-3">
                      <div className="col-sm-4">
                        <strong>Phone:</strong>
                      </div>
                      <div className="col-sm-8">
                        {shopOwnerData?.phone || 'Not provided'}
                      </div>
                    </div>
                    <div className="row mb-3">
                      <div className="col-sm-4">
                        <strong>Address:</strong>
                      </div>
                      <div className="col-sm-8">
                        {shopOwnerData?.address || 'Not provided'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;