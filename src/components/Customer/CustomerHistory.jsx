import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useShop } from '../../contexts/ShopContext';
import { useAdmin } from '../../contexts/AdminContext';
import { getAllCustomers } from '../../services/customerService';
import { getBillsByCustomer } from '../../services/billService';

const CustomerHistory = () => {
  const { phone } = useParams();
  const { currentUser } = useAuth();
  const { shop, shopId, loading: shopLoading, userRole, hasPermission } = useShop();
  const { adminUser, shopOwnerData } = useAdmin();
  const [customerData, setCustomerData] = useState(null);
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Decode phone number from URL
  const decodedPhone = decodeURIComponent(phone || '');
  
  // Check if user is admin
  const isAdmin = adminUser && shopOwnerData;
  // Get the correct shop ID (either from admin context or shop context)
  const effectiveShopId = isAdmin ? shopOwnerData?.id : shopId;

  useEffect(() => {
    const loadCustomerHistory = async () => {
      // Wait for shop context to load (unless admin)
      if (!isAdmin && shopLoading) {
        return;
      }

      // Check if user has permission to view customer details (skip for admin)
      if (!isAdmin && !hasPermission('view_customers')) {
        setError('Access Restricted: You need "view_customers" permission to view customer details');
        setLoading(false);
        return;
      }

      if (!decodedPhone || !effectiveShopId) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        console.log('Loading customer history for phone:', decodedPhone, 'shopId:', effectiveShopId);
        
        // Get all customers to find customer details
        const allCustomersData = await getAllCustomers(effectiveShopId);
        
        // Find the specific customer by phone
        let foundCustomer = null;
        
        // Try to find customer by matching phone numbers
        for (const customer of allCustomersData) {
          const customerPhone = customer.phone || customer.phoneNumber;
          
          // Try multiple comparison methods
          const exactMatch = customerPhone === decodedPhone;
          const urlMatch = customerPhone === phone;
          const digitsOnlyMatch = customerPhone?.replace(/\D/g, '') === decodedPhone?.replace(/\D/g, '');
          const reverseMatch1 = customerPhone === decodedPhone?.replace(/\D/g, '');
          const reverseMatch2 = decodedPhone === customerPhone?.replace(/\D/g, '');
          
          if (exactMatch || urlMatch || digitsOnlyMatch || reverseMatch1 || reverseMatch2) {
            foundCustomer = customer;
            break;
          }
        }
        
        if (foundCustomer) {
          setCustomerData({
            name: foundCustomer.name,
            phoneNumber: foundCustomer.phone || foundCustomer.phoneNumber,
            email: foundCustomer.email || '',
            address: foundCustomer.address || ''
          });
          
          // Fetch bills directly using the API endpoint that works
          console.log('Fetching bills for customer phone:', decodedPhone);
          const customerBills = await getBillsByCustomer(decodedPhone, effectiveShopId);
          console.log('Fetched bills:', customerBills);
          console.log('First bill structure:', customerBills[0]);
          console.log('First bill total_amount:', customerBills[0]?.total_amount);
          console.log('First bill totalPrice:', customerBills[0]?.totalPrice);
          console.log('First bill created_at:', customerBills[0]?.created_at);
          console.log('First bill date:', customerBills[0]?.date);
          setBills(customerBills || []);
          setError('');
        } else {
          // Even if customer not found, try to fetch bills by phone
          console.log('Customer not found in list, attempting to fetch bills by phone:', decodedPhone);
          try {
            const customerBills = await getBillsByCustomer(decodedPhone, effectiveShopId);
            console.log('Fetched bills:', customerBills);
            if (customerBills && customerBills.length > 0) {
              // If we found bills, create customer data from first bill
              const firstBill = customerBills[0];
              setCustomerData({
                name: firstBill.customerName || 'Unknown',
                phoneNumber: decodedPhone,
                email: firstBill.customerEmail || '',
                address: firstBill.customerAddress || ''
              });
              setBills(customerBills);
              setError('');
            } else {
              setError(`No customer found with phone number: ${decodedPhone}`);
            }
          } catch (billError) {
            console.error('Error fetching bills:', billError);
            setError(`No customer found with phone number: ${decodedPhone}`);
          }
        }
        
      } catch (error) {
        console.error('Error loading customer history:', error);
        setError('Failed to load customer history: ' + error.message);
      } finally {
        setLoading(false);
      }
    };

    loadCustomerHistory();
  }, [decodedPhone, effectiveShopId, shopLoading, hasPermission, isAdmin]);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount || 0);
  };

  const formatDate = (date) => {
    if (!date) return 'N/A';
    
    let dateObj;
    if (date.toDate) {
      dateObj = date.toDate();
    } else if (date instanceof Date) {
      dateObj = date;
    } else {
      dateObj = new Date(date);
    }
    
    if (isNaN(dateObj.getTime())) return 'Invalid Date';
    
    return dateObj.toLocaleDateString('en-IN');
  };

  // Calculate totals
  const totalAmount = bills.reduce((sum, bill) => {
    const billTotal = parseFloat(bill.totalPrice || bill.total_amount || bill.totalAmount || bill.total || 0);
    return sum + billTotal;
  }, 0);
  const totalWeight = bills.reduce((sum, bill) => {
    if (bill.totalWeight) return sum + bill.totalWeight;
    if (bill.goldItems) {
      return sum + bill.goldItems.reduce((itemSum, item) => itemSum + (parseFloat(item.weight) || 0), 0);
    }
    if (bill.items) {
      return sum + bill.items.reduce((itemSum, item) => itemSum + (parseFloat(item.weight) || 0), 0);
    }
    return sum;
  }, 0);

  if (loading || shopLoading) {
    return (
      <div className="container mt-4">
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-2 text-muted">Loading customer history...</p>
        </div>
      </div>
    );
  }

  if (error && bills.length === 0) {
    return (
      <div className="container mt-4">
        <div className="alert alert-danger text-center">
          <i className="fas fa-exclamation-triangle me-2"></i>
          <h4>Error</h4>
          <p>{error}</p>
          <Link to={userRole === 'owner' ? '/admin' : '/dashboard'} className="btn btn-primary">
            <i className="fas fa-arrow-left me-2"></i>
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (bills.length === 0) {
    return (
      <div className="container mt-4">
        <div className="text-center py-5">
          <i className="fas fa-history text-muted" style={{fontSize: '4rem'}}></i>
          <h4 className="mt-3 text-muted">No purchase history found</h4>
          <p className="text-muted">
            {customerData 
              ? `No bills found for ${customerData.name} (${decodedPhone})`
              : `No customer found for phone number: ${decodedPhone}`
            }
          </p>
          {customerData && (
            <div className="mt-4">
              <p><strong>Customer:</strong> {customerData.name}</p>
              {customerData.email && <p><strong>Email:</strong> {customerData.email}</p>}
              {customerData.address && <p><strong>Address:</strong> {customerData.address}</p>}
            </div>
          )}
          <Link to={userRole === 'owner' ? '/admin' : '/dashboard'} className="btn btn-primary mt-3">
            <i className="fas fa-arrow-left me-2"></i>
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const customerName = customerData?.name || bills[0]?.customerName || 'Unknown Customer';
  const customerAddress = customerData?.address || bills[0]?.customerAddress || '';

  return (
    <div className="container mt-4">
      {/* Customer Info Card */}
      <div className="card shadow-lg mb-4" style={{borderRadius: '15px', background: 'linear-gradient(135deg, #007bff 0%, #0056b3 100%)'}}>
        <div className="card-body text-white p-4">
          <div className="row align-items-center">
            <div className="col-auto">
              <div className="bg-white text-primary rounded-circle d-flex align-items-center justify-content-center" 
                   style={{width: '60px', height: '60px', fontSize: '24px'}}>
                <i className="fas fa-user"></i>
              </div>
            </div>
            <div className="col">
              <h3 className="mb-1 text-white">
                <i className="fas fa-user me-2"></i>
                Customer Purchase History
              </h3>
              <div className="row">
                <div className="col-md-4">
                  <h4 className="text-white mb-1">{customerName}</h4>
                  <p className="mb-1">
                    <i className="fas fa-phone me-2"></i>
                    {decodedPhone}
                  </p>
                  {customerAddress && (
                    <p className="mb-0">
                      <i className="fas fa-map-marker-alt me-2"></i>
                      {customerAddress}
                    </p>
                  )}
                </div>
                <div className="col-md-4 text-center">
                  <h5 className="text-white mb-1">Total Purchases</h5>
                  <h3 className="text-warning mb-0">{formatCurrency(totalAmount)}</h3>
                </div>
                <div className="col-md-4 text-center">
                  <h5 className="text-white mb-1">Total Weight</h5>
                  <h3 className="text-warning mb-0">
                    <i className="fas fa-weight-hanging me-2"></i>
                    {totalWeight.toFixed(2)} g
                  </h3>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Purchase History Table */}
      <div className="card shadow-sm">
        <div className="card-header bg-dark text-white">
          <div className="d-flex justify-content-between align-items-center">
            <h5 className="mb-0">
              <i className="fas fa-receipt me-2"></i>
              Purchase History ({bills.length} bills)
            </h5>
            <Link to={userRole === 'owner' ? '/admin' : '/dashboard'} className="btn btn-outline-light btn-sm">
              <i className="fas fa-arrow-left me-2"></i>
              Back to Dashboard
            </Link>
          </div>
        </div>
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-hover mb-0">
              <thead className="table-light">
                <tr>
                  <th>BILL NUMBER</th>
                  <th>DATE</th>
                  <th>ITEMS</th>
                  <th>WEIGHT</th>
                  <th>AMOUNT</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {bills.map((bill) => {
                  const items = bill.goldItems || bill.items || [];
                  const billWeight = items.reduce((sum, item) => sum + (parseFloat(item.weight) || 0), 0);
                  const billAmount = parseFloat(bill.totalPrice || bill.total_amount || bill.totalAmount || bill.total || 0);
                  
                  return (
                    <tr key={bill.id}>
                      <td>
                        <strong className="text-primary">{bill.billNumber || `BILL-${String(bill.id || '').slice(-6) || 'XXX'}`}</strong>
                      </td>
                      <td>
                        <div>
                          {formatDate(bill.date || bill.createdAt || bill.created_at)}
                          {(bill.createdAt || bill.created_at) && (
                            <div className="small text-muted">
                              {(() => {
                                const dateStr = bill.createdAt || bill.created_at;
                                const dateObj = dateStr.toDate ? dateStr.toDate() : new Date(dateStr);
                                return dateObj.toLocaleTimeString('en-IN', {
                                  hour: '2-digit',
                                  minute: '2-digit'
                                });
                              })()}
                            </div>
                          )}
                        </div>
                      </td>
                      <td>
                        <div>
                          {items.map((item, index) => (
                            <div key={index} className="small">
                              <span className="badge bg-secondary me-1">{item.itemName || 'Item'}</span>
                              <span className="text-muted">({item.purity || 'N/A'})</span>
                            </div>
                          ))}
                          {items.length === 0 && <span className="text-muted">No items</span>}
                        </div>
                      </td>
                      <td>
                        <span className="badge bg-warning text-dark" style={{fontSize: '0.9rem'}}>
                          <i className="fas fa-weight-hanging me-1"></i>
                          {billWeight.toFixed(2)} g
                        </span>
                      </td>
                      <td>
                        <strong className="text-success h6">
                          {formatCurrency(billAmount)}
                        </strong>
                      </td>
                      <td>
                        <Link 
                          to={`/receipt/${bill.id}`} 
                          className="btn btn-outline-primary btn-sm"
                          title="View Receipt"
                        >
                          <i className="fas fa-eye me-1"></i>
                          View
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerHistory;
