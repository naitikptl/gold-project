import React, { useState } from 'react';
import { useShop } from '../../contexts/ShopContext';
import { getAllCustomers } from '../../services/customerService';
import { getBillsByShop } from '../../services/billService';

const DatabaseDebug = () => {
  const { shopId } = useShop();
  const [customers, setCustomers] = useState([]);
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(false);
  const [debugInfo, setDebugInfo] = useState('');

  const fetchData = async () => {
    if (!shopId) {
      setDebugInfo('No shop ID available');
      return;
    }
    
    setLoading(true);
    setDebugInfo('Fetching data from PHP backend...');
    
    try {
      // Fetch customers
      const customersData = await getAllCustomers(shopId);
      setCustomers(customersData || []);
      
      // Fetch bills
      const billsData = await getBillsByShop(shopId);
      setBills(billsData || []);
      
      setDebugInfo(`Successfully fetched ${customersData?.length || 0} customers and ${billsData?.length || 0} bills from PHP backend`);
    } catch (error) {
      console.error('Error fetching debug data:', error);
      setDebugInfo(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const testApiConnection = async () => {
    setLoading(true);
    setDebugInfo('Testing API connection...');
    
    try {
      // Test a simple API call
      const response = await fetch('/api/auth?endpoint=profile', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (response.ok) {
        setDebugInfo('✅ API connection successful');
      } else {
        setDebugInfo(`❌ API connection failed: ${response.status}`);
      }
    } catch (error) {
      setDebugInfo(`❌ API connection error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mt-4">
      <div className="row">
        <div className="col-12">
          <h2>PHP Backend Debug</h2>
          <p className="text-muted">Debug tools for PHP backend integration</p>
          
          <div className="card mb-4">
            <div className="card-header">
              <h5>Debug Actions</h5>
            </div>
            <div className="card-body">
              <button 
                onClick={testApiConnection}
                className="btn btn-primary me-2"
                disabled={loading}
              >
                {loading ? 'Testing...' : 'Test API Connection'}
              </button>
              
              <button 
                onClick={fetchData}
                className="btn btn-info me-2"
                disabled={loading || !shopId}
              >
                {loading ? 'Loading...' : 'Fetch Shop Data'}
              </button>
            </div>
          </div>

          {debugInfo && (
            <div className="card mb-4">
              <div className="card-header">
                <h6>Debug Info</h6>
              </div>
              <div className="card-body">
                <pre style={{ backgroundColor: '#f8f9fa', padding: '10px', fontSize: '12px' }}>
                  {debugInfo}
                </pre>
              </div>
            </div>
          )}

          <div className="row">
            <div className="col-md-6">
              <div className="card">
                <div className="card-header">
                  <h6>Customers ({customers.length})</h6>
                </div>
                <div className="card-body" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                  {customers.length === 0 ? (
                    <p className="text-muted">No customers found</p>
                  ) : (
                    <div style={{ fontSize: '12px' }}>
                      {customers.slice(0, 10).map((customer, index) => (
                        <div key={customer.id || index} className="border-bottom py-1">
                          <strong>{customer.name}</strong> - {customer.phone}
                        </div>
                      ))}
                      {customers.length > 10 && (
                        <div className="text-muted mt-2">... and {customers.length - 10} more</div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="col-md-6">
              <div className="card">
                <div className="card-header">
                  <h6>Bills ({bills.length})</h6>
                </div>
                <div className="card-body" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                  {bills.length === 0 ? (
                    <p className="text-muted">No bills found</p>
                  ) : (
                    <div style={{ fontSize: '12px' }}>
                      {bills.slice(0, 10).map((bill, index) => (
                        <div key={bill.id || index} className="border-bottom py-1">
                          <strong>#{bill.billNumber}</strong> - ₹{bill.totalAmount}
                          <div className="text-muted">{bill.customerName} ({bill.customerPhone})</div>
                        </div>
                      ))}
                      {bills.length > 10 && (
                        <div className="text-muted mt-2">... and {bills.length - 10} more</div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DatabaseDebug;