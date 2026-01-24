import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useShop } from '../../contexts/ShopContext';
import { getAllCustomers } from '../../services/customerService';
import { getBillsByShop } from '../../services/billService';

const Customers = () => {
  const { currentUser } = useAuth();
  const { shop, shopId, loading: shopLoading, userRole, hasPermission } = useShop();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [customerStats, setCustomerStats] = useState({});
  const [refreshing, setRefreshing] = useState(false);

  const handleRefreshStats = async () => {
    if (!shopId) return;
    
    try {
      setRefreshing(true);
      // TODO: Implement customer stats recalculation with PHP backend
      console.log('Stats recalculation not yet implemented with PHP backend');
      // Refresh the customer data
      await fetchCustomers();
    } catch (error) {
      console.error('Error refreshing customer stats:', error);
      alert('Failed to refresh customer statistics. Please try again.');
    } finally {
      setRefreshing(false);
    }
  };

  const fetchCustomers = async () => {
    try {
      setLoading(true);
        
        if (!shopId) {
          setCustomers([]);
          setCustomerStats({});
          setLoading(false);
          return;
        }
        
        // Fetch customers by shop
        const customersData = await getAllCustomers(shopId);
        
        // Fetch bills by shop to calculate customer statistics
        const bills = await getBillsByShop(shopId);
        console.log('Fetched bills for stats calculation:', bills);
        console.log('Sample bill structure:', bills[0]);
        
        // Calculate stats for each customer
        const stats = {};
        customersData.forEach(customer => {
          const phoneKey = customer.phone || customer.phoneNumber;
          
          const customerBills = bills.filter(bill => {
            // Normalize phone numbers for comparison
            const normalizePhone = (phone) => {
              if (!phone) return '';
              return String(phone).replace(/\D/g, '').replace(/^91/, '');
            };
            
            const billPhone = normalizePhone(bill.customerPhone);
            const customerPhone = normalizePhone(phoneKey);
            
            return billPhone === customerPhone;
          });
          
          const totalSpent = customerBills.reduce((sum, bill) => {
            // Try multiple field names for total price
            const billTotal = parseFloat(bill.totalPrice || bill.total_amount || bill.totalAmount || bill.total || 0);
            return sum + billTotal;
          }, 0);

          // Use calculated stats or fall back to stored customer stats
          stats[phoneKey] = {
            totalBills: customerBills.length || customer.totalBills || 0,
            totalSpent: totalSpent || customer.totalSpent || 0,
            lastPurchase: customerBills.length > 0 
              ? customerBills.sort((a, b) => {
                  const aTime = a.createdAt?.toDate?.() || new Date(a.date || 0);
                  const bTime = b.createdAt?.toDate?.() || new Date(b.date || 0);
                  return bTime - aTime;
                })[0].createdAt || customerBills[0].date
              : customer.lastVisit || null
          };
        });
        
        setCustomers(customersData);
        setCustomerStats(stats);
      } catch (error) {
        console.error('Error fetching customers:', error);
        // Set empty data on error
        setCustomers([]);
        setCustomerStats({});
      } finally {
        setLoading(false);
      }
    };

  useEffect(() => {
    if (currentUser && !shopLoading) {
      if (shopId) {
        fetchCustomers();
      } else {
        // User is logged in but has no shop
        setLoading(false);
      }
    }
  }, [currentUser, shopId, shopLoading]);

  const filteredCustomers = customers.filter(customer =>
    customer.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (customer.phone || customer.phoneNumber || '').includes(searchTerm) ||
    customer.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return 'Never';
    
    // Handle different date formats
    let date;
    if (timestamp.toDate && typeof timestamp.toDate === 'function') {
      // Firebase Timestamp
      date = timestamp.toDate();
    } else if (timestamp instanceof Date) {
      // Already a Date object
      date = timestamp;
    } else {
      // String date
      date = new Date(timestamp);
    }
    
    // Check if date is valid
    if (isNaN(date.getTime())) return 'Never';
    
    return date.toLocaleDateString('en-IN', {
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
          <p className="mt-2">Loading customers...</p>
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
            <p>You need to set up your shop first before you can manage customers.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-4" >
      {/* Header */}
      <div className="row mb-4">
        <div className="col-md-6">
          <h2 className="fw-bold mb-2">Customers</h2>
          <p className="text-muted">Manage your customer database</p>
        </div>
        <div className="col-md-6 text-end">
          <button 
            onClick={handleRefreshStats}
            disabled={refreshing}
            className="btn btn-outline-secondary me-2"
            title="Refresh customer statistics from bills"
          >
            {refreshing ? (
              <>
                <span className="spinner-border spinner-border-sm me-1" role="status"></span>
                Updating...
              </>
            ) : (
              <>
                <i className="fas fa-sync-alt me-1"></i>
                Refresh Stats
              </>
            )}
          </button>
          <Link to="/new-bill" className="btn btn-primary">
            <i className="fas fa-plus me-1"></i>
            Add New Customer
          </Link>
        </div>
      </div>

      {/* Search */}
      <div className="row mb-4">
        <div className="col-md-6">
          <div className="input-group">
            <span className="input-group-text">
              <i className="fas fa-search"></i>
            </span>
            <input
              type="text"
              className="form-control"
              placeholder="Search customers by name, phone, or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        <div className="col-md-6">
          <div className="d-flex justify-content-end align-items-center">
            <span className="text-muted">
              {filteredCustomers.length} of {customers.length} customers
            </span>
          </div>
        </div>
      </div>

      {/* Customer Cards */}
      {filteredCustomers.length === 0 ? (
        <div className="text-center py-5">
          <i className="fas fa-users text-muted mb-3" style={{fontSize: '4rem'}}></i>
          <h4 className="text-muted mb-3">
            {customers.length === 0 ? 'No customers yet' : 'No customers found'}
          </h4>
          <p className="text-muted mb-4">
            {customers.length === 0 
              ? 'Create your first bill to add customers to your database.'
              : 'Try adjusting your search terms.'
            }
          </p>
          {customers.length === 0 && (
            <Link to="/new-bill" className="btn btn-primary">
              Create First Bill
            </Link>
          )}
        </div>
      ) : (
        <div className="row">
          {filteredCustomers.map((customer) => {
            const phoneKey = customer.phone || customer.phoneNumber;
            const stats = customerStats[phoneKey] || customerStats[customer.phone] || customerStats[customer.phoneNumber] || {};
            return (
              <div key={customer.id} className="col-md-6 col-lg-4 mb-4">
                <div className="card h-100 shadow-sm">
                  <div className="card-body">
                    <div className="d-flex justify-content-between align-items-start mb-3">
                      <div className="flex-grow-1">
                        <h5 className="card-title mb-1">{customer.name}</h5>
                        <p className="card-text text-muted mb-0">
                          <i className="fas fa-phone me-1"></i>
                          {phoneKey || 'No phone number'}
                        </p>
                        {customer.email && (
                          <p className="card-text text-muted mb-0">
                            <i className="fas fa-envelope me-1"></i>
                            {customer.email}
                          </p>
                        )}
                      </div>
                      <div className="dropdown">
                        <button
                          className="btn btn-sm btn-outline-secondary dropdown-toggle"
                          type="button"
                          data-bs-toggle="dropdown"
                        >
                          <i className="fas fa-ellipsis-v"></i>
                        </button>
                        <ul className="dropdown-menu">
                          <li>
                            <Link 
                              className="dropdown-item" 
                              to={`/customer-history/${phoneKey}`}
                            >
                              <i className="fas fa-history me-2"></i>
                              View History
                            </Link>
                          </li>
                          <li>
                            <Link 
                              className="dropdown-item" 
                              to={`/new-bill?customer=${phoneKey}`}
                            >
                              <i className="fas fa-plus me-2"></i>
                              New Bill
                            </Link>
                          </li>
                        </ul>
                      </div>
                    </div>

                    {customer.address && (
                      <p className="card-text text-muted mb-3">
                        <i className="fas fa-map-marker-alt me-1"></i>
                        {customer.address}
                      </p>
                    )}

                    <div className="row text-center">
                      <div className="col-4">
                        <div className="border-end">
                          <h6 className="text-primary mb-0">{stats.totalBills || 0}</h6>
                          <small className="text-muted">Bills</small>
                        </div>
                      </div>
                      <div className="col-8">
                        <h6 className="text-success mb-0">
                          {formatCurrency(stats.totalSpent || 0)}
                        </h6>
                        <small className="text-muted">Total Spent</small>
                      </div>
                    </div>

                    <hr />

                    <div className="d-flex justify-content-between align-items-center">
                      <small className="text-muted">
                        Last purchase: {formatDate(stats.lastPurchase)}
                      </small>
                      {hasPermission('view_customers') ? (
                        <Link 
                          to={`/customer-history/${phoneKey}`}
                          className="btn btn-sm btn-outline-primary"
                        >
                          View Details
                        </Link>
                      ) : (
                        <button 
                          className="btn btn-sm btn-outline-secondary" 
                          disabled
                          title="You don't have permission to view customer details"
                          onClick={(e) => {
                            e.preventDefault();
                            alert('Access Restricted: You need "view_customers" permission to view customer details');
                          }}
                        >
                          <i className="fas fa-lock me-1"></i>
                          No Permission
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Customers;
