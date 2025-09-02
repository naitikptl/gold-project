import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    phone: ''
  });
  const [loginMethod, setLoginMethod] = useState('email'); // 'email' or 'phone'
  const [verificationCode, setVerificationCode] = useState('');
  const [showVerification, setShowVerification] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { login, loginWithPhone, verifyPhone } = useAuth();
  const navigate = useNavigate();

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    
    if (!formData.email || !formData.password) {
      setError('Please fill in all fields');
      return;
    }

    try {
      setError('');
      setLoading(true);
      await login(formData.email, formData.password);
      navigate('/shop-selection');
    } catch (error) {
      console.error('Login error:', error);
      setError('Failed to log in. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handlePhoneLogin = async (e) => {
    e.preventDefault();
    
    if (!formData.phone) {
      setError('Please enter your phone number');
      return;
    }

    try {
      setError('');
      setLoading(true);
      await loginWithPhone(formData.phone);
      setShowVerification(true);
    } catch (error) {
      console.error('Phone login error:', error);
      setError('Failed to send verification code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e) => {
    e.preventDefault();
    
    if (!verificationCode) {
      setError('Please enter the verification code');
      return;
    }

    try {
      setError('');
      setLoading(true);
      await verifyPhone(verificationCode);
      navigate('/shop-selection');
    } catch (error) {
      console.error('Verification error:', error);
      setError('Invalid verification code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (showVerification) {
    return (
      <div className="container mt-5">
        <div className="row justify-content-center">
          <div className="col-md-6">
            <div className="card shadow">
              <div className="card-body">
                <h3 className="card-title text-center mb-4">
                  <i className="fas fa-mobile-alt text-primary me-2"></i>
                  Verify Phone Number
                </h3>
                
                {error && (
                  <div className="alert alert-danger" role="alert">
                    {error}
                  </div>
                )}

                <p className="text-center text-muted mb-4">
                  We sent a verification code to {formData.phone}
                </p>

                <form onSubmit={handleVerifyCode}>
                  <div className="mb-3">
                    <label htmlFor="verificationCode" className="form-label">
                      Verification Code
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      id="verificationCode"
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value)}
                      placeholder="Enter 6-digit code"
                      maxLength="6"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary w-100"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                        Verifying...
                      </>
                    ) : (
                      'Verify & Login'
                    )}
                  </button>
                </form>

                <div className="text-center mt-3">
                  <button
                    className="btn btn-link"
                    onClick={() => {
                      setShowVerification(false);
                      setVerificationCode('');
                      setError('');
                    }}
                  >
                    Back to Login
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mt-5">
      <div className="row justify-content-center">
        <div className="col-md-6">
          <div className="card shadow">
            <div className="card-body">
              <h3 className="card-title text-center mb-4">
                <i className="fas fa-sign-in-alt text-primary me-2"></i>
                Login
              </h3>

              {error && (
                <div className="alert alert-danger" role="alert">
                  {error}
                </div>
              )}

              {/* Login Method Toggle */}
              <div className="row mb-4">
                <div className="col">
                  <div className="btn-group w-100" role="group">
                    <button
                      type="button"
                      className={`btn ${loginMethod === 'email' ? 'btn-primary' : 'btn-outline-primary'}`}
                      onClick={() => setLoginMethod('email')}
                    >
                      <i className="fas fa-envelope me-1"></i>
                      Email
                    </button>
                    <button
                      type="button"
                      className={`btn ${loginMethod === 'phone' ? 'btn-primary' : 'btn-outline-primary'}`}
                      onClick={() => setLoginMethod('phone')}
                    >
                      <i className="fas fa-phone me-1"></i>
                      Phone
                    </button>
                  </div>
                </div>
              </div>

              {/* Email Login Form */}
              {loginMethod === 'email' && (
                <form onSubmit={handleEmailLogin}>
                  <div className="mb-3">
                    <label htmlFor="email" className="form-label">
                      Email Address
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
                    />
                  </div>

                  <div className="mb-3">
                    <label htmlFor="password" className="form-label">
                      Password
                    </label>
                    <input
                      type="password"
                      className="form-control"
                      id="password"
                      name="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      placeholder="Enter your password"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary w-100"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                        Logging in...
                      </>
                    ) : (
                      'Login with Email'
                    )}
                  </button>
                </form>
              )}

              {/* Phone Login Form */}
              {loginMethod === 'phone' && (
                <form onSubmit={handlePhoneLogin}>
                  <div className="mb-3">
                    <label htmlFor="phone" className="form-label">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      className="form-control"
                      id="phone"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      placeholder="+91 XXXXXXXXXX"
                      required
                    />
                    <div className="form-text">
                      Enter phone number with country code (e.g., +91 for India)
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary w-100"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                        Sending Code...
                      </>
                    ) : (
                      'Send Verification Code'
                    )}
                  </button>
                </form>
              )}

              <div className="text-center mt-4">
                <p className="mb-0">
                  Don't have an account?{' '}
                  <Link to="/signup" className="text-decoration-none">
                    Sign up here
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
