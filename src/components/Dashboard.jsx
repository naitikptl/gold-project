import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useShop } from '../contexts/ShopContext';
import { getBillsByShop } from '../services/billService';
import { getAllCustomers } from '../services/customerService';

const Dashboard = () => {
  const { currentUser } = useAuth();
  const { shop, shopId, loading: shopLoading } = useShop();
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
            const aTime = a.createdAt?.toDate?.() || new Date(a.date || 0);
            const bTime = b.createdAt?.toDate?.() || new Date(b.date || 0);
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

  const formatDate = (timestamp) => {
    if (!timestamp) return '';
    return timestamp.toDate().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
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

  // Show message if no shop is set up
  if (!shopId) {
    return (
      <div className="container py-5">
        <div className="text-center">
          <div className="alert alert-warning">
            <h4>Shop Setup Required</h4>
            <p>Please set up your shop to access the dashboard and start managing your business.</p>
            <Link to="/shop-setup" className="btn btn-primary">
              Set Up Shop
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-page bg-light min-vh-100" >
      <div className="container py-4">
        {/* Welcome Header */}
        <div className="row mb-4">
          <div className="col">
            <div className="card shadow-sm border-0 " style={{background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'}}>
              <div className="card-body text-white">
                <div className="row align-items-center">
                  <div className="col-md-8">
                    <h2 className="fw-bold mb-2">
                      <i className="fas fa-tachometer-alt me-2"></i>
                      Business Dashboard
                    </h2>
                    <p className="mb-0 opacity-75">Welcome back! Here's an overview of your gold shop performance.</p>
                  </div>
                  <div className="col-md-4 text-end d-none d-md-block">
                    <i className="fas fa-chart-line fa-3x opacity-50"></i>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

      {/* Quick Actions */}
      <div className="row mb-4">
        <div className="col">
          <div className="card shadow-sm">
            <div className="card-body">
              <h5 className="card-title mb-3">
                <i className="fas fa-bolt text-warning me-2"></i>
                Quick Actions
              </h5>
              <div className="row g-2">
                <div className="col-md-3">
                  <Link to="/new-bill" className="btn btn-dark w-100">
                    <i className="fas fa-plus me-1"></i>
                    New Bill
                  </Link>
                </div>
                <div className="col-md-3">
                  <Link to="/customers" className="btn btn-outline-dark w-100">
                    <i className="fas fa-users me-1"></i>
                    Customers
                  </Link>
                </div>
                <div className="col-md-3">
                  <Link to="/my-bills" className="btn btn-outline-dark w-100">
                    <i className="fas fa-receipt me-1"></i>
                    All Bills
                  </Link>
                </div>
               
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="row mb-4">
        <div className="col-md-3 mb-3">
          <div className="card text-white shadow-sm" style={{background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'}}>
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h3 className="card-title mb-1">{stats.totalBills}</h3>
                  <p className="card-text mb-0">Total Bills</p>
                </div>
                <i className="fas fa-receipt fa-2x opacity-75"></i>
              </div>
            </div>
          </div>
        </div>
        
        <div className="col-md-3 mb-3">
          <div className="card text-white shadow-sm" style={{background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)'}}>
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h3 className="card-title mb-1">{stats.totalCustomers}</h3>
                  <p className="card-text mb-0">Customers</p>
                </div>
                <i className="fas fa-users fa-2x opacity-75"></i>
              </div>
            </div>
          </div>
        </div>
        
        <div className="col-md-3 mb-3">
          <div className="card text-white shadow-sm" style={{background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)'}}>
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h3 className="card-title mb-1">{formatCurrency(stats.totalRevenue)}</h3>
                  <p className="card-text mb-0">Total Revenue</p>
                </div>
                <i className="fas fa-chart-line fa-2x opacity-75"></i>
              </div>
            </div>
          </div>
        </div>
        
        <div className="col-md-3 mb-3">
          <div className="card text-white shadow-sm" style={{background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)'}}>
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h3 className="card-title mb-1">
                    {stats.recentBills.length > 0 
                      ? formatDate(stats.recentBills[0].createdAt)
                      : 'No bills'
                    }
                  </h3>
                  <p className="card-text mb-0">Last Bill</p>
                </div>
                <i className="fas fa-calendar fa-2x opacity-75"></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Bills */}
      <div className="row">
        <div className="col-lg-8">
          <div className="card shadow-sm">
            <div className="card-header d-flex justify-content-between align-items-center">
              <h5 className="mb-0">
                <i className="fas fa-history text-primary me-2"></i>
                Recent Bills
              </h5>
              <Link to="/my-bills" className="btn btn-sm btn-outline-dark">
                View All
              </Link>
            </div>
            <div className="card-body">
              {stats.recentBills.length === 0 ? (
                <div className="text-center py-4">
                  <i className="fas fa-receipt text-muted mb-3" style={{fontSize: '3rem'}}></i>
                  <p className="text-muted mb-3">No bills created yet</p>
                  <Link to="/new-bill" className="btn btn-dark">
                    Create Your First Bill
                  </Link>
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
                          <td>{formatDate(bill.createdAt)}</td>
                          <td>
                            <span className="badge bg-secondary">
                              {(bill.goldItems || []).length} items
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
        
        {/* Gold Rates Widget */}
        <div className="col-lg-4">
          <div className="card shadow-sm">
            <div className="card-header">
              <h5 className="mb-0">
                <i className="fas fa-coins text-warning me-2"></i>
                Current Gold Rates
              </h5>
            </div>
            <div className="card-body">
              <div className="row text-center">
                <div className="col-6 mb-3">
                  <div className="border rounded p-2">
                    <h6 className="text-warning mb-1">24K Gold</h6>
                    <strong>₹6,200/g</strong>
                  </div>
                </div>
                <div className="col-6 mb-3">
                  <div className="border rounded p-2">
                    <h6 className="text-warning mb-1">22K Gold</h6>
                    <strong>₹5,700/g</strong>
                  </div>
                </div>
                <div className="col-6 mb-3">
                  <div className="border rounded p-2">
                    <h6 className="text-warning mb-1">18K Gold</h6>
                    <strong>₹4,650/g</strong>
                  </div>
                </div>
                <div className="col-6 mb-3">
                  <div className="border rounded p-2">
                    <h6 className="text-warning mb-1">14K Gold</h6>
                    <strong>₹3,620/g</strong>
                  </div>
                </div>
              </div>
              <small className="text-muted">
                <i className="fas fa-info-circle me-1"></i>
                Rates updated daily
              </small>
            </div>
          </div>
        </div>
      </div>
    </div>
    </div>
  );
};

export default Dashboard;
