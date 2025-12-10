import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useShop } from '../contexts/ShopContext';
import { migratePhoneNumbers, verifyDataConsistency } from '../services/dataMigrationService';

const DatabaseDebug = () => {
  const { shopId } = useShop();
  const [customers, setCustomers] = useState([]);
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(false);
  const [migrating, setMigrating] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null);

  const fetchData = async () => {
    if (!shopId) return;
    
    setLoading(true);
    try {
      // Fetch all customers
      const customersQuery = query(
        collection(db, 'customers'),
        where('shopId', '==', shopId)
      );
      const customersSnapshot = await getDocs(customersQuery);
      const customersData = customersSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setCustomers(customersData);

      // Fetch all bills
      const billsQuery = query(
        collection(db, 'bills'),
        where('shopId', '==', shopId)
      );
      const billsSnapshot = await getDocs(billsQuery);
      const billsData = billsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setBills(billsData);

      console.log('Customers:', customersData);
      console.log('Bills:', billsData);
      
    } catch (error) {
      console.error('Error fetching debug data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMigration = async () => {
    if (!shopId) return;
    
    setMigrating(true);
    try {
      const result = await migratePhoneNumbers(shopId);
      console.log('Migration result:', result);
      alert(`Migration completed! Updated ${result.documentsUpdated} documents.`);
      
      // Refresh data after migration
      await fetchData();
      
      // Verify data consistency
      const verification = await verifyDataConsistency(shopId);
      setVerificationResult(verification);
      
    } catch (error) {
      console.error('Migration failed:', error);
      alert('Migration failed. Check console for details.');
    } finally {
      setMigrating(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [shopId]);

  return (
      <div className="container py-4">
      <h2>Database Debug</h2>
      <div className="mb-3">
        <button className="btn btn-primary me-2" onClick={fetchData} disabled={loading}>
          {loading ? 'Loading...' : 'Refresh Data'}
        </button>
        <button className="btn btn-warning me-2" onClick={handleMigration} disabled={migrating || !shopId}>
          {migrating ? 'Migrating...' : 'Fix Phone Numbers'}
        </button>
      </div>

      {verificationResult && (
        <div className="alert alert-info mb-3">
          <h5>Data Verification Result:</h5>
          <p>Total Customers: {verificationResult.totalCustomers}</p>
          <p>Total Bills: {verificationResult.totalBills}</p>
          <p>Issues Found: {verificationResult.issues.length}</p>
          {verificationResult.issues.length > 0 && (
            <div>
              <strong>Issues:</strong>
              <ul>
                {verificationResult.issues.map((issue, index) => (
                  <li key={index}>
                    {issue.type}: {JSON.stringify(issue)}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="row">
        <div className="col-md-6">
          <h3>Customers ({customers.length})</h3>
          <div className="table-responsive">
            <table className="table table-sm">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Phone Number</th>
                  <th>Total Bills</th>
                  <th>Total Spent</th>
                </tr>
              </thead>
              <tbody>
                {customers.map(customer => (
                  <tr key={customer.id}>
                    <td>{customer.name}</td>
                    <td>{customer.phone}</td>
                    <td>{customer.phoneNumber}</td>
                    <td>{customer.totalBills || 0}</td>
                    <td>₹{customer.totalSpent || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="col-md-6">
          <h3>Bills ({bills.length})</h3>
          <div className="table-responsive">
            <table className="table table-sm">
              <thead>
                <tr>
                  <th>Bill #</th>
                  <th>Customer Name</th>
                  <th>Customer Phone</th>
                  <th>Total</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {bills.map(bill => (
                  <tr key={bill.id}>
                    <td>{bill.billNumber}</td>
                    <td>{bill.customerName}</td>
                    <td>{bill.customerPhone}</td>
                    <td>₹{bill.totalPrice || 0}</td>
                    <td>
                      {bill.date ? 
                        (bill.date.toDate ? bill.date.toDate().toLocaleDateString() : new Date(bill.date).toLocaleDateString())
                        : 'N/A'
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="mt-4">
        <h4>Phone Number Analysis</h4>
        <div className="row">
          <div className="col-md-6">
            <h5>Customer Phone Numbers:</h5>
            <ul>
              {customers.map(customer => (
                <li key={customer.id}>
                  {customer.name}: 
                  phone="{customer.phone}", 
                  phoneNumber="{customer.phoneNumber}"
                </li>
              ))}
            </ul>
          </div>
          <div className="col-md-6">
            <h5>Bill Phone Numbers:</h5>
            <ul>
              {bills.map(bill => (
                <li key={bill.id}>
                  {bill.billNumber}: customerPhone="{bill.customerPhone}"
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DatabaseDebug;