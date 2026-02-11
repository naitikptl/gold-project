import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useShop } from '../../contexts/ShopContext';
import { useAdmin } from '../../contexts/AdminContext';
import { getBillById } from '../../services/billService';
import { QRCodeSVG } from 'qrcode.react';
import { printReceipt, downloadReceiptHTML } from '../../services/pdfService';

const Receipt = () => {
  const { billId } = useParams();
  const { currentUser } = useAuth();
  const { shop, shopId, userRole } = useShop();
  const { adminUser, shopOwnerData } = useAdmin();
  const [bill, setBill] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Determine if user is admin and get appropriate context
  const isAdmin = adminUser && shopOwnerData;
  const effectiveShopId = isAdmin ? shopOwnerData?.id : shopId;
  const backLink = isAdmin ? '/admin/dashboard' : (userRole === 'owner' ? '/admin/dashboard' : '/my-bills');

  useEffect(() => {
    const loadBill = async () => {
      try {
        if (billId) {
          const billData = await getBillById(billId);
          setBill(billData);
        } else {
          setError('No bill ID provided');
        }
      } catch (error) {
        console.error('Error loading bill:', error);
        setError('Failed to load bill details: ' + error.message);
      } finally {
        setLoading(false);
      }
    };

    loadBill();
  }, [billId]);

  const handlePrint = () => {
    if (bill) {
      printReceipt(bill);
    }
  };

  const handleDownload = () => {
    if (bill) {
      downloadReceiptHTML(bill);
    }
  };

  const handleShare = () => {
    if (navigator.share && bill) {
      navigator.share({
        title: `Receipt ${bill.billNumber || 'N/A'}`,
        text: `Gold Shop Receipt for ${bill.customerName || 'Customer'} - Total: ₹${(bill.totalPrice || 0).toFixed(2)}`,
        url: window.location.href
      }).catch(console.error);
    } else {
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(window.location.href).then(() => {
        alert('Receipt link copied to clipboard!');
      }).catch(() => {
        alert('Unable to share. Please copy the URL manually.');
      });
    }
  };

  const handleWhatsApp = () => {
    if (bill) {
      const message = `Hi ${bill.customerName || 'Customer'}, here is your Gold Shop receipt:
      
Receipt No: ${bill.billNumber || 'N/A'}
Date: ${formatDate(bill.date)}
Items: ${(bill.goldItems || []).length} item(s)
Total Weight: ${(bill.totalWeight || 0).toFixed(2)}g
Total Amount: ₹${(bill.totalPrice || 0).toFixed(2)}

View full receipt: ${window.location.href}

Thank you for your business!`;
      
      const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
      window.open(whatsappUrl, '_blank');
    }
  };

  const formatCurrency = (amount) => {
    return `₹${amount.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="container mt-4 text-center">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="mt-2">Loading receipt...</p>
      </div>
    );
  }

  if (error || !bill) {
    return (
      <div className="container mt-4">
        <div className="alert alert-danger">
          <h4>Error</h4>
          <p>{error || 'Receipt not found'}</p>
          <Link to={backLink} className="btn btn-primary">
            Back to {isAdmin ? 'Dashboard' : 'Bills'}
          </Link>
        </div>
      </div>
    );
  }

  const qrCodeData = JSON.stringify({
    billId: billId,
    billNumber: bill.billNumber || 'N/A',
    customerPhone: bill.customerPhone || '',
    totalAmount: bill.totalPrice || 0,
    date: bill.date
  });

  return (
    <div className="container py-4">
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <div className="card shadow-lg" id="receipt">
            <div className="card-header bg-primary text-white text-center">
              <h3 className="mb-0">Gold Shop Receipt</h3>
            </div>
            <div className="card-body">
              {/* Shop Information */}
              <div className="text-center mb-4">
                <h4>{bill.shopName || 'Gold Shop'}</h4>
                <p className="mb-1">{bill.shopAddress || 'Shop Address'}</p>
                <p className="mb-1">Phone: {bill.shopPhone || 'Contact Number'}</p>
                {bill.shopGstin && <p className="mb-0">GSTIN: {bill.shopGstin}</p>}
              </div>

              <hr />

              {/* Bill Details */}
              <div className="row mb-3">
                <div className="col-6">
                  <strong>Bill Number:</strong> {bill.billNumber || 'N/A'}
                </div>
                <div className="col-6 text-end">
                  <strong>Date:</strong> {formatDate(bill.date)}
                </div>
              </div>

              {/* Customer Information */}
              <div className="mb-4">
                <h5>Customer Details</h5>
                <p className="mb-1"><strong>Name:</strong> {bill.customerName || 'N/A'}</p>
                <p className="mb-1"><strong>Phone:</strong> {bill.customerPhone || 'N/A'}</p>
                {bill.customerEmail && <p className="mb-1"><strong>Email:</strong> {bill.customerEmail}</p>}
                {bill.customerAddress && <p className="mb-0"><strong>Address:</strong> {bill.customerAddress}</p>}
              </div>

              {/* Items */}
              <div className="mb-4">
                <h5>Items</h5>
                <div className="table-responsive">
                  <table className="table table-striped">
                    <thead>
                      <tr>
                        <th>Item</th>
                        <th>Purity</th>
                        <th>Weight (g)</th>
                        <th>Rate/g</th>
                        <th>Making</th>
                        <th>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(bill.goldItems || []).map((item, index) => (
                        <tr key={index}>
                          <td>{item.name || 'Unknown Item'}</td>
                          <td>{item.purity || 'N/A'}</td>
                          <td>{parseFloat(item.weight || 0).toFixed(2)}</td>
                          <td>{formatCurrency(item.pricePerGram || 0)}</td>
                          <td>{formatCurrency(item.makingCharges || 0)}</td>
                          <td>{formatCurrency(item.totalPrice || 0)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Totals */}
              <div className="row">
                <div className="col-md-6">
                  <div className="text-center">
                    <QRCodeSVG value={qrCodeData} size={150} />
                    <p className="small mt-2">Scan for verification</p>
                  </div>
                </div>
                <div className="col-md-6">
                  <table className="table">
                    <tbody>
                      <tr>
                        <td>Base Amount:</td>
                        <td className="text-end">{formatCurrency(bill.baseAmount || (bill.subtotal - bill.makingCharges) || 0)}</td>
                      </tr>
                      <tr>
                        <td>Making Charges:</td>
                        <td className="text-end">{formatCurrency(bill.makingCharges || 0)}</td>
                      </tr>
                      <tr>
                        <td>Subtotal:</td>
                        <td className="text-end">{formatCurrency(bill.subtotal || bill.totalPrice || 0)}</td>
                      </tr>
                      <tr>
                        <td>GST ({bill.gstRate || 0}%):</td>
                        <td className="text-end">{formatCurrency(bill.gstAmount || 0)}</td>
                      </tr>
                      <tr className="table-active">
                        <th>Total Amount:</th>
                        <th className="text-end">{formatCurrency(bill.totalPrice || 0)}</th>
                      </tr>
                    </tbody>
                  </table>
                  <p className="small mb-0"><strong>Payment Method:</strong> {bill.paymentMethod || 'Cash'}</p>
                  <p className="small"><strong>Total Weight:</strong> {(bill.totalWeight || 0).toFixed(2)} grams</p>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="text-center mt-4 d-print-none">
            <div className="row g-2 justify-content-center">
              <div className="col-auto">
                <button onClick={handlePrint} className="btn btn-primary">
                  <i className="fas fa-print me-1"></i>
                  Print Receipt
                </button>
              </div>
              <div className="col-auto">
                <button onClick={handleDownload} className="btn btn-success">
                  <i className="fas fa-download me-1"></i>
                  Download
                </button>
              </div>
              <div className="col-auto">
                <button onClick={handleWhatsApp} className="btn btn-success">
                  <i className="fab fa-whatsapp me-1"></i>
                  WhatsApp
                </button>
              </div>
              <div className="col-auto">
                <button onClick={handleShare} className="btn btn-info">
                  <i className="fas fa-share me-1"></i>
                  Share
                </button>
              </div>
              <div className="col-auto">
                <Link to={backLink} className="btn btn-secondary">
                  <i className="fas fa-arrow-left me-1"></i>
                  Back to {isAdmin ? 'Dashboard' : 'Bills'}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Receipt;
