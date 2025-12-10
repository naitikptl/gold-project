import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useShop } from '../contexts/ShopContext';
import { getCustomerBillHistory, normalizePhoneNumber, getCustomerByPhone } from '../services/customerService';
import { getBillsByShop } from '../services/billService';

const CustomerHistory = () => {
  const { phone } = useParams();
  const { shopId } = useShop();
  const [customerData, setCustomerData] = useState(null);
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadCustomerHistory = async () => {
      if (!phone || !shopId) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        console.log('=== CUSTOMER HISTORY DEBUG ===');
        console.log('Original phone from URL:', phone);
        console.log('ShopId:', shopId);
        
        // Try multiple phone number formats
        const phoneVariations = [
          phone,                           // Original
          normalizePhoneNumber(phone),     // Normalized
          phone.replace(/\D/g, ''),       // Digits only
          phone.replace(/\D/g, '').replace(/^91/, ''), // Remove country code
          '91' + phone.replace(/\D/g, '').replace(/^91/, ''), // Add country code
        ];
        
        console.log('Phone variations to try:', phoneVariations);
        
        // Method 1: Try the customer service function
        let customerData = null;
        let customerBills = [];
        
        for (const phoneVar of phoneVariations) {
          try {
            console.log('Trying customer lookup with phone:', phoneVar);
            const customer = await getCustomerByPhone(phoneVar, shopId);
            if (customer) {
              console.log('Found customer:', customer);
              customerData = customer;
              break;
            }
          } catch (e) {
            console.log('Customer lookup failed for phone:', phoneVar, e.message);
          }
        }
        
        // Method 2: Get ALL bills for the shop and manually filter
        console.log('Fetching all shop bills for manual filtering...');
        const allBills = await getBillsByShop(shopId);
        console.log('Total bills in shop:', allBills.length);
        
        // Filter bills by matching any phone variation
        customerBills = allBills.filter(bill => {
          const billPhone = bill.customerPhone || '';
          const normalizedBillPhone = normalizePhoneNumber(billPhone);
          
          console.log('Checking bill:', bill.billNumber, 'with phone:', billPhone, 'normalized:', normalizedBillPhone);
          
          // Check if any phone variation matches
          return phoneVariations.some(phoneVar => {
            const normalizedVar = normalizePhoneNumber(phoneVar);
            return billPhone === phoneVar || 
                   normalizedBillPhone === normalizedVar ||
                   billPhone === normalizedVar ||
                   normalizedBillPhone === phoneVar;
          });
        });
        
        console.log('Filtered bills for customer:', customerBills.length);
        console.log('Bills found:', customerBills.map(b => ({ billNumber: b.billNumber, customerPhone: b.customerPhone, totalPrice: b.totalPrice })));
        
        // If we found bills but no customer record, create basic customer data from bill
        if (customerBills.length > 0 && !customerData) {
          const firstBill = customerBills[0];
          customerData = {
            name: firstBill.customerName || 'Unknown Customer',
            phoneNumber: firstBill.customerPhone,
            email: '',
            address: firstBill.customerAddress || ''
          };
          console.log('Created customer data from bill:', customerData);
        }
        
        if (customerData || customerBills.length > 0) {
          setCustomerData(customerData);
          setBills(customerBills);
          setError('');
        } else {
          console.log('No customer or bills found for any phone variation');
          setError('No purchase history found for this customer');
        }
        
      } catch (error) {
        console.error('Error loading customer history:', error);
        setError('Failed to load customer history: ' + error.message);
      } finally {
        setLoading(false);
      }
    };

    loadCustomerHistory();
  }, [phone, shopId]);

  const formatCurrency = (amount) => {
    return `₹${amount.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-IN');
  };

  const getTotalPurchases = () => {
    return bills.reduce((total, bill) => total + bill.totalPrice, 0);
  };

  const getTotalWeight = () => {
    return bills.reduce((total, bill) => total + bill.totalWeight, 0);
  };

  if (loading) {
    return (
      <div className="container mt-4 text-center">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="mt-2">Loading customer history...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mt-4">
        <div className="alert alert-danger">
          <h4>Error</h4>
          <p>{error}</p>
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
              ? `No bills found for ${customerData.name} (${phone})`
              : `No customer found for phone number: ${phone}`
            }
          </p>
          {customerData && (
            <div className="mt-4">
              <p><strong>Customer:</strong> {customerData.name}</p>
              {customerData.email && <p><strong>Email:</strong> {customerData.email}</p>}
              {customerData.address && <p><strong>Address:</strong> {customerData.address}</p>}
            </div>
          )}
        </div>
      </div>
    );
  }

  const customerName = customerData?.name || bills[0]?.customerName || 'Unknown Customer';

  return (
    <div className="container mt-4">
      <div className="row">
        <div className="col-12">
          <div className="card shadow mb-4">
            <div className="card-header bg-primary text-white">
              <h4 className="mb-0">
                <i className="fas fa-user me-2"></i>
                Customer Purchase History
              </h4>
            </div>
            <div className="card-body">
              <div className="row">
                <div className="col-md-6">
                  <h5>{customerName}</h5>
                  <p className="text-muted">
                    <i className="fas fa-phone me-1"></i>
                    {phone}
                  </p>
                  {customerData?.email && (
                    <p className="text-muted">
                      <i className="fas fa-envelope me-1"></i>
                      {customerData.email}
                    </p>
                  )}
                  {customerData?.address && (
                    <p className="text-muted">
                      <i className="fas fa-map-marker-alt me-1"></i>
                      {customerData.address}
                    </p>
                  )}
                </div>
                <div className="col-md-6 text-md-end">
                  <div className="row">
                    <div className="col-6">
                      <h6 className="text-muted mb-1">Total Purchases</h6>
                      <h5 className="text-success">{formatCurrency(getTotalPurchases())}</h5>
                    </div>
                    <div className="col-6">
                      <h6 className="text-muted mb-1">Total Weight</h6>
                      <h5 className="text-warning">{getTotalWeight().toFixed(2)} g</h5>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="card shadow">
            <div className="card-header">
              <h5 className="mb-0">
                <i className="fas fa-receipt me-2"></i>
                Purchase History ({bills.length} bills)
              </h5>
            </div>
            <div className="card-body">
              <div className="table-responsive">
                <table className="table table-hover">
                  <thead className="table-dark">
                    <tr>
                      <th>Bill Number</th>
                      <th>Date</th>
                      <th>Items</th>
                      <th>Weight</th>
                      <th>Amount</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bills.map((bill) => (
                      <tr key={bill.id}>
                        <td>
                          <strong>{bill.billNumber}</strong>
                        </td>
                        <td>{formatDate(bill.date)}</td>
                        <td>
                          <div>
                            {bill.goldItems.map((item, index) => (
                              <div key={index} className="small">
                                {item.itemName} ({item.purity})
                              </div>
                            ))}
                          </div>
                        </td>
                        <td>
                          <span className="badge bg-warning text-dark">
                            {bill.totalWeight.toFixed(2)} g
                          </span>
                        </td>
                        <td>
                          <strong className="text-success">
                            {formatCurrency(bill.totalPrice)}
                          </strong>
                        </td>
                        <td>
                          <a 
                            href={`/receipt/${bill.id}`} 
                            className="btn btn-sm btn-outline-primary"
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <i className="fas fa-eye me-1"></i>
                            View
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerHistory;
