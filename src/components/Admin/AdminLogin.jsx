import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAdmin } from '../../contexts/AdminContext';

const AdminLogin = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState('');

  const { adminUser, shopOwnerData, adminLogin, error, loading: adminLoading } = useAdmin();
  const navigate = useNavigate();

  // Redirect if already logged in
  useEffect(() => {
    if (adminUser && shopOwnerData && !adminLoading) {
      navigate('/admin/dashboard', { replace: true });
    }
  }, [adminUser, shopOwnerData, adminLoading, navigate]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setLocalError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.email || !formData.password) {
      setLocalError('Please fill in all fields');
      return;
    }

    try {
      setLoading(true);
      setLocalError('');
      await adminLogin(formData.email, formData.password);
      navigate('/admin/dashboard');
    } catch (error) {
      setLocalError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="d-flex align-items-center justify-content-center bg-light" style={{minHeight: 'calc(100vh - 75px)'}}>
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-6 col-lg-4">
            <div className="card shadow-lg border-0">
              <div className="card-body p-5">
                {/* Header */}
                <div className="text-center mb-4">
                  <div className="bg-primary text-white rounded-circle d-inline-flex align-items-center justify-content-center mb-3" 
                       style={{width: '60px', height: '60px'}}>
                    <i className="fas fa-user-shield fa-2x"></i>
                  </div>
                  <h3 className="fw-bold text-dark mb-2">Shop Owner Login</h3>
                  <p className="text-muted">Access your admin dashboard</p>
                </div>

                {/* Error Alert */}
                {(localError || error) && (
                  <div className="alert alert-danger" role="alert">
                    <i className="fas fa-exclamation-triangle me-2"></i>
                    {localError || error}
                  </div>
                )}

                {/* Login Form */}
                <form onSubmit={handleSubmit}>
                  <div className="mb-3">
                    <label htmlFor="email" className="form-label fw-semibold">
                      <i className="fas fa-envelope me-2"></i>Email Address
                    </label>
                    <input
                      type="email"
                      className="form-control form-control-lg"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="Enter your email"
                      disabled={loading}
                      required
                    />
                  </div>

                  <div className="mb-4">
                    <label htmlFor="password" className="form-label fw-semibold">
                      <i className="fas fa-lock me-2"></i>Password
                    </label>
                    <input
                      type="password"
                      className="form-control form-control-lg"
                      id="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Enter your password"
                      disabled={loading}
                      required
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
                        Signing In...
                      </>
                    ) : (
                      <>
                        <i className="fas fa-sign-in-alt me-2"></i>
                        Sign In to Admin Panel
                      </>
                    )}
                  </button>
                </form>

                {/* Links */}
                <div className="text-center">
                  <div className="border-top pt-3 mt-3">
                    <p className="text-muted mb-2">Don't have a shop account?</p>
                    <Link to="/admin/register" className="btn btn-outline-primary btn-sm">
                      <i className="fas fa-store me-2"></i>
                      Register Your Shop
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
            <div className="card mt-4 bg-primary text-white">
              <div className="card-body text-center py-3">
                <h6 className="mb-2">
                  <i className="fas fa-info-circle me-2"></i>
                  Shop Owner Features
                </h6>
                <div className="row text-center small">
                  <div className="col-6">
                    <i className="fas fa-chart-bar d-block mb-1"></i>
                    Analytics
                  </div>
                  <div className="col-6">
                    <i className="fas fa-users d-block mb-1"></i>
                    Employee Management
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

export default AdminLogin;