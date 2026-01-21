import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAdmin } from '../../contexts/AdminContext';

const AdminRegister = () => {
  const [formData, setFormData] = useState({
    ownerName: '',
    shopName: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    address: '',
    gstNumber: ''
  });
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState('');
  const [success, setSuccess] = useState('');

  const { registerShopOwner, error } = useAdmin();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setLocalError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!formData.ownerName || !formData.shopName || !formData.email || !formData.password || !formData.phone) {
      setLocalError('Please fill in all required fields');
      return;
    }

    if (formData.password.length < 6) {
      setLocalError('Password must be at least 6 characters');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setLocalError('Passwords do not match');
      return;
    }

    // Validate phone number format (Indian mobile number)
    const phoneRegex = /^[6-9]\d{9}$/;
    if (!phoneRegex.test(formData.phone.replace(/\D/g, ''))) {
      setLocalError('Please enter a valid 10-digit Indian mobile number');
      return;
    }

    try {
      setLoading(true);
      setLocalError('');
      await registerShopOwner(formData);
      setSuccess('Shop registered successfully! Redirecting to admin panel...');
      
      setTimeout(() => {
        navigate('/admin/dashboard');
      }, 2000);
    } catch (error) {
      setLocalError(error.message);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="d-flex align-items-center justify-content-center bg-light" style={{minHeight: 'calc(100vh - 75px)'}}>
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-md-6">
              <div className="card shadow-lg border-0">
                <div className="card-body text-center p-5">
                  <div className="text-success mb-4">
                    <i className="fas fa-check-circle fa-4x"></i>
                  </div>
                  <h3 className="text-success mb-3">Registration Successful!</h3>
                  <p className="text-muted mb-4">{success}</p>
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="d-flex align-items-center justify-content-center bg-light py-4" style={{minHeight: 'calc(100vh - 75px)'}}>
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-8 col-lg-6">
            <div className="card shadow-lg border-0">
              <div className="card-body p-5">
                {/* Header */}
                <div className="text-center mb-4">
                  <div className="bg-primary text-white rounded-circle d-inline-flex align-items-center justify-content-center mb-3" 
                       style={{width: '60px', height: '60px'}}>
                    <i className="fas fa-store fa-2x"></i>
                  </div>
                  <h3 className="fw-bold text-dark mb-2">Register Your Shop</h3>
                  <p className="text-muted">Create your shop admin account</p>
                </div>

                {/* Error Alert */}
                {(localError || error) && (
                  <div className="alert alert-danger" role="alert">
                    <i className="fas fa-exclamation-triangle me-2"></i>
                    {localError || error}
                  </div>
                )}

                {/* Registration Form */}
                <form onSubmit={handleSubmit}>
                  <div className="row mb-3">
                    <div className="col-md-6">
                      <label htmlFor="ownerName" className="form-label fw-semibold">
                        <i className="fas fa-user me-2"></i>Owner Name *
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        id="ownerName"
                        name="ownerName"
                        value={formData.ownerName}
                        onChange={handleChange}
                        placeholder="Your full name"
                        disabled={loading}
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label htmlFor="shopName" className="form-label fw-semibold">
                        <i className="fas fa-store me-2"></i>Shop Name *
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        id="shopName"
                        name="shopName"
                        value={formData.shopName}
                        onChange={handleChange}
                        placeholder="Your shop name"
                        disabled={loading}
                        required
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label htmlFor="email" className="form-label fw-semibold">
                      <i className="fas fa-envelope me-2"></i>Email Address *
                    </label>
                    <input
                      type="email"
                      className="form-control"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="owner@example.com"
                      disabled={loading}
                      required
                    />
                  </div>

                  <div className="row mb-3">
                    <div className="col-md-6">
                      <label htmlFor="password" className="form-label fw-semibold">
                        <i className="fas fa-lock me-2"></i>Password *
                      </label>
                      <input
                        type="password"
                        className="form-control"
                        id="password"
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        placeholder="At least 6 characters"
                        disabled={loading}
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label htmlFor="confirmPassword" className="form-label fw-semibold">
                        <i className="fas fa-lock me-2"></i>Confirm Password *
                      </label>
                      <input
                        type="password"
                        className="form-control"
                        id="confirmPassword"
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        placeholder="Repeat password"
                        disabled={loading}
                        required
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label htmlFor="phone" className="form-label fw-semibold">
                      <i className="fas fa-phone me-2"></i>Phone Number
                    </label>
                    <input
                      type="tel"
                      className="form-control"
                      id="phone"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="Enter 10-digit mobile number (e.g., 9876543210)"
                      disabled={loading}
                    />
                  </div>

                  <div className="mb-3">
                    <label htmlFor="gstNumber" className="form-label fw-semibold">
                      <i className="fas fa-file-invoice me-2"></i>GST Number
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      id="gstNumber"
                      name="gstNumber"
                      value={formData.gstNumber}
                      onChange={handleChange}
                      placeholder="Enter 15-digit GST number (e.g., 22AAAAA0000A1Z5)"
                      maxLength="15"
                      disabled={loading}
                      style={{ textTransform: 'uppercase' }}
                    />
                    <small className="text-muted">Optional - Enter your shop's GST number if registered</small>
                  </div>

                  <div className="mb-4">
                    <label htmlFor="address" className="form-label fw-semibold">
                      <i className="fas fa-map-marker-alt me-2"></i>Shop Address
                    </label>
                    <textarea
                      className="form-control"
                      id="address"
                      name="address"
                      rows="3"
                      value={formData.address}
                      onChange={handleChange}
                      placeholder="Shop address"
                      disabled={loading}
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary btn-lg w-100 mb-3"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status">
                          <span className="visually-hidden">Loading...</span>
                        </span>
                        Creating Shop Account...
                      </>
                    ) : (
                      <>
                        <i className="fas fa-plus-circle me-2"></i>
                        Create Shop Account
                      </>
                    )}
                  </button>
                </form>

                {/* Links */}
                <div className="text-center">
                  <div className="border-top pt-3 mt-3">
                    <p className="text-muted mb-2">Already have a shop account?</p>
                    <Link to="/admin/login" className="btn btn-outline-primary btn-sm">
                      <i className="fas fa-sign-in-alt me-2"></i>
                      Sign In to Admin Panel
                    </Link>
                  </div>
                  
                  <div className="mt-3">
                    <Link to="/login" className="text-muted text-decoration-none">
                      <i className="fas fa-arrow-left me-2"></i>
                      Employee Login
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* Info Card */}
            <div className="card mt-4 bg-success text-white">
              <div className="card-body text-center py-3">
                <h6 className="mb-2">
                  <i className="fas fa-star me-2"></i>
                  What You Get
                </h6>
                <div className="row text-center small">
                  <div className="col-3">
                    <i className="fas fa-chart-line d-block mb-1"></i>
                    Analytics
                  </div>
                  <div className="col-3">
                    <i className="fas fa-users d-block mb-1"></i>
                    Employee Tokens
                  </div>
                  <div className="col-3">
                    <i className="fas fa-cog d-block mb-1"></i>
                    Shop Management
                  </div>
                  <div className="col-3">
                    <i className="fas fa-shield-alt d-block mb-1"></i>
                    Full Control
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminRegister;