import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useShop } from '../../contexts/ShopContext';
import { getBillsByShop } from '../../services/billService';

const MyBills = () => {
  const { currentUser } = useAuth();
  const { shopId } = useShop();
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadBills = async () => {
      if (!currentUser || !shopId) {
        setLoading(false);
        return;
      }

      try {
        const billsData = await getBillsByShop(shopId);
        setBills(billsData);
      } catch (error) {
        console.error('Error loading bills:', error);
        setError('Failed to load bills');
      } finally {
        setLoading(false);
      }
    };

    loadBills();
  }, [currentUser, shopId]);

  const formatCurrency = (amount) => {
    const value = parseFloat(amount) || 0;
    return `₹${value.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-IN');
  };

  if (loading) {
    return (
      <div className="container mt-4 text-center">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="mt-2">Loading bills...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container py-4">
        <div className="alert alert-danger">
          <h4>Error</h4>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>
          <i className="fas fa-receipt me-2"></i>
          My Bills
        </h2>
        <Link to="/new-bill" className="btn btn-primary">
          <i className="fas fa-plus me-1"></i>
          New Bill
        </Link>
      </div>

      {bills.length === 0 ? (
        <div className="text-center py-5">
          <i className="fas fa-receipt text-muted" style={{fontSize: '4rem'}}></i>
          <h4 className="mt-3 text-muted">No bills found</h4>
          <p className="text-muted">Create your first bill to get started</p>
          <Link to="/new-bill" className="btn btn-primary">
            Create New Bill
          </Link>
        </div>
      ) : (
        <div className="card shadow">
          <div className="card-body">
            <div className="table-responsive">
              <table className="table table-hover">
                <thead className="table-dark">
                  <tr>
                    <th>Bill Number</th>
                    <th>Date</th>
                    <th>Customer</th>
                    <th>Items</th>
                    <th>Total Amount</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {bills.map((bill) => (
                    <tr key={bill.id}>
                      <td>
                        <strong>{bill.billNumber || bill.bill_number}</strong>
                      </td>
                      <td>{formatDate(bill.date || bill.bill_date || bill.created_at)}</td>
                      <td>
                        <div>
                          <strong>{bill.customerName || bill.customer_name || 'N/A'}</strong>
                          <br />
                          <small className="text-muted">{bill.customerPhone || bill.customer_phone || ''}</small>
                        </div>
                      </td>
                      <td>
                        <span className="badge bg-info">
                          {bill.itemCount || (bill.items || bill.goldItems || []).length} item{((bill.itemCount || (bill.items || bill.goldItems || []).length) !== 1) ? 's' : ''}
                        </span>
                        <br />
                        <small className="text-muted">
                          {parseFloat(bill.totalWeight || bill.total_weight || 0).toFixed(2)}g total
                        </small>
                      </td>
                      <td>
                        <strong className="text-success">
                          {formatCurrency(bill.totalPrice || bill.total_amount || bill.final_amount)}
                        </strong>
                      </td>
                      <td>
                        <Link 
                          to={`/receipt/${bill.id}`} 
                          className="btn btn-sm btn-outline-primary"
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
          </div>
        </div>
      )}
    </div>
  );
};

export default MyBills;
