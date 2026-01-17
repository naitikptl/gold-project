import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import authService from '../../services/authService';
import shopService from '../../services/shopService';

const EmployeeRegister = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    token: '',
    password: '',
    confirmPassword: '',
    fullName: '',
    phoneNumber: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [tokenValidated, setTokenValidated] = useState(false);
  const [shopName, setShopName] = useState('');

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setError('');
  };

  const validateToken = async () => {
    if (!formData.email || !formData.token) {
      setError('Please enter both email and token first');
      return;
    }

    setLoading(true);
    try {
      const tokenData = await shopService.validateEmployeeToken(formData.token);
      
      if (tokenData.employee_email !== formData.email) {
        throw new Error('Email does not match the token');
      }

      // Pre-fill employee name if provided
      if (tokenData.employee_name) {
        setFormData(prev => ({
          ...prev,
          fullName: tokenData.employee_name
        }));
      }

      setShopName(tokenData.shop_name);
      setTokenValidated(true);
      setError('');
    } catch (error) {
      setError(error.message || 'Invalid token. Please check with your shop owner.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validation
    if (!formData.fullName) {
      setError('Full name is required');
      return;
    }

    if (!formData.password || formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);

    try {
      // Register employee with complete data
      await authService.employeeRegister({
        email: formData.email,
        token: formData.token,
        password: formData.password,
        fullName: formData.fullName,
        phoneNumber: formData.phoneNumber || '' // Send empty string if not provided
      });

      alert('Registration successful! You can now login with your email and password.');
      navigate('/employee-login');
    } catch (error) {
      console.error('Employee registration error:', error);
      setError(error.message || 'Failed to register. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="d-flex align-items-center justify-content-center bg-light py-4" style={{minHeight: '100vh'}}>
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-6 col-lg-5">
            <div className="card shadow-lg border-0">
              <div className="card-body p-5">
                {/* Header */}
                <div className="text-center mb-4">
                  <div className="bg-success text-white rounded-circle d-inline-flex align-items-center justify-content-center mb-3" 
                       style={{width: '60px', height: '60px'}}>
                    <i className="fas fa-user-plus fa-2x"></i>
                  </div>
                  <h3 className="fw-bold text-dark mb-2">Employee Registration</h3>
                  <p className="text-muted">Join your shop with the token provided by your owner</p>
                </div>

                {/* Error Alert */}
                {error && (
                  <div className="alert alert-danger" role="alert">
                    <i className="fas fa-exclamation-triangle me-2"></i>
                    {error}
                  </div>
                )}

                {/* Success Alert - Token Validated */}
                {tokenValidated && (
                  <div className="alert alert-success" role="alert">
                    <i className="fas fa-check-circle me-2"></i>
                    Token validated! Joining shop: <strong>{shopName}</strong>
                  </div>
                )}

                {/* Registration Form */}
                <form onSubmit={handleSubmit}>
                  {/* Step 1: Email and Token */}
                  <div className="mb-3">
                    <label htmlFor="email" className="form-label fw-semibold">
                      <i className="fas fa-envelope me-2"></i>Email Address
                    </label>
                    <input
                      type="email"
                      className="form-control"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="Enter your email"
                      required
                      disabled={tokenValidated || loading}
                    />
                  </div>

                  <div className="mb-3">
                    <label htmlFor="token" className="form-label fw-semibold">
                      <i className="fas fa-key me-2"></i>Access Token
                    </label>
                    <input
                      type="text"
                      className="form-control font-monospace"
                      id="token"
                      name="token"
                      value={formData.token}
                      onChange={handleInputChange}
                      placeholder="Enter your access token"
                      required
                      disabled={tokenValidated || loading}
                    />
                  </div>

                  {!tokenValidated && (
                    <button
                      type="button"
                      className="btn btn-outline-success w-100 mb-4"
                      onClick={validateToken}
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                          Validating...
                        </>
                      ) : (
                        <>
                          <i className="fas fa-check me-2"></i>
                          Validate Token
                        </>
                      )}
                    </button>
                  )}

                  {/* Step 2: Complete Registration (shown after token validation) */}
                  {tokenValidated && (
                    <>
                      <hr className="my-4" />
                      <p className="text-muted text-center mb-3">Complete your registration details</p>

                      <div className="mb-3">
                        <label htmlFor="fullName" className="form-label fw-semibold">
                          <i className="fas fa-user me-2"></i>Full Name
                        </label>
                        <input
                          type="text"
                          className="form-control"
                          id="fullName"
                          name="fullName"
                          value={formData.fullName}
                          onChange={handleInputChange}
                          placeholder="Enter your full name"
                          required
                          disabled={loading}
                        />
                      </div>

                      <div className="mb-3">
                        <label htmlFor="phoneNumber" className="form-label fw-semibold">
                          <i className="fas fa-phone me-2"></i>Phone Number (Optional)
                        </label>
                        <input
                          type="tel"
                          className="form-control"
                          id="phoneNumber"
                          name="phoneNumber"
                          value={formData.phoneNumber}
                          onChange={handleInputChange}
                          placeholder="Enter your phone number"
                          disabled={loading}
                        />
                      </div>

                      <div className="mb-3">
                        <label htmlFor="password" className="form-label fw-semibold">
                          <i className="fas fa-lock me-2"></i>Password
                        </label>
                        <input
                          type="password"
                          className="form-control"
                          id="password"
                          name="password"
                          value={formData.password}
                          onChange={handleInputChange}
                          placeholder="Create a password (min 6 characters)"
                          required
                          disabled={loading}
                        />
                      </div>

                      <div className="mb-4">
                        <label htmlFor="confirmPassword" className="form-label fw-semibold">
                          <i className="fas fa-lock me-2"></i>Confirm Password
                        </label>
                        <input
                          type="password"
                          className="form-control"
                          id="confirmPassword"
                          name="confirmPassword"
                          value={formData.confirmPassword}
                          onChange={handleInputChange}
                          placeholder="Confirm your password"
                          required
                          disabled={loading}
                        />
                      </div>

                      <button
                        type="submit"
                        className="btn btn-success btn-lg w-100 mb-3"
                        disabled={loading}
                      >
                        {loading ? (
                          <>
                            <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                            Registering...
                          </>
                        ) : (
                          <>
                            <i className="fas fa-user-check me-2"></i>
                            Complete Registration
                          </>
                        )}
                      </button>
                    </>
                  )}
                </form>

                {/* Links */}
                <div className="text-center mt-4">
                  <p className="text-muted mb-2">
                    Already registered?{' '}
                    <Link to="/login" className="text-success text-decoration-none fw-semibold">
                      Login Here
                    </Link>
                  </p>
                  <p className="text-muted mb-0">
                    <Link to="/" className="text-decoration-none">
                      <i className="fas fa-arrow-left me-2"></i>
                      Back to Home
                    </Link>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmployeeRegister;
