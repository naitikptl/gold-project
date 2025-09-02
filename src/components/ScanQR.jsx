import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const ScanQR = () => {
  const [scannedData, setScannedData] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleManualInput = (e) => {
    e.preventDefault();
    
    if (!scannedData.trim()) {
      setError('Please enter QR code data or customer phone number');
      return;
    }

    try {
      // Try to parse as JSON (QR code data)
      const data = JSON.parse(scannedData);
      
      if (data.type === 'bill' && data.billId) {
        navigate(`/receipt/${data.billId}`);
      } else if (data.type === 'customer' && data.phone) {
        navigate(`/customer-history/${encodeURIComponent(data.phone)}`);
      } else {
        setError('Invalid QR code format');
      }
    } catch (jsonError) {
      // If not JSON, treat as phone number
      const phone = scannedData.trim();
      if (phone) {
        navigate(`/customer-history/${encodeURIComponent(phone)}`);
      } else {
        setError('Invalid input format');
      }
    }
  };

  return (
    <div className="container mt-4">
      <div className="row justify-content-center">
        <div className="col-md-6">
          <div className="card shadow">
            <div className="card-header bg-primary text-white text-center">
              <h4 className="mb-0">
                <i className="fas fa-qrcode me-2"></i>
                Scan QR Code
              </h4>
            </div>
            <div className="card-body">
              {error && (
                <div className="alert alert-danger" role="alert">
                  {error}
                </div>
              )}

              <div className="text-center mb-4">
                <i className="fas fa-qrcode text-primary" style={{fontSize: '5rem'}}></i>
                <p className="mt-3 text-muted">
                  Scan a QR code from a receipt to view bill details or customer history
                </p>
              </div>

              <div className="alert alert-info">
                <h6 className="alert-heading">
                  <i className="fas fa-info-circle me-2"></i>
                  Manual Input
                </h6>
                <p className="mb-0">
                  You can manually enter the QR code data or customer phone number below:
                </p>
              </div>

              <form onSubmit={handleManualInput}>
                <div className="mb-3">
                  <label htmlFor="qrData" className="form-label">
                    QR Code Data or Phone Number
                  </label>
                  <textarea
                    className="form-control"
                    id="qrData"
                    rows="3"
                    value={scannedData}
                    onChange={(e) => {
                      setScannedData(e.target.value);
                      setError('');
                    }}
                    placeholder="Enter QR code data or customer phone number (e.g., +91XXXXXXXXXX)"
                  />
                  <div className="form-text">
                    Examples:
                    <br />
                    • Phone: +911234567890
                    <br />
                    • QR Data: {"{"}&quot;type&quot;:&quot;bill&quot;,&quot;billId&quot;:&quot;xyz123&quot;{"}"}
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary w-100"
                  disabled={!scannedData.trim()}
                >
                  <i className="fas fa-search me-2"></i>
                  Process Input
                </button>
              </form>

              <hr className="my-4" />

              <div className="text-center">
                <h6 className="text-muted mb-3">Quick Actions</h6>
                <div className="d-grid gap-2">
                  <button
                    className="btn btn-outline-secondary"
                    onClick={() => navigate('/my-bills')}
                  >
                    <i className="fas fa-receipt me-2"></i>
                    View All Bills
                  </button>
                  <button
                    className="btn btn-outline-primary"
                    onClick={() => navigate('/new-bill')}
                  >
                    <i className="fas fa-plus me-2"></i>
                    Create New Bill
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ScanQR;
