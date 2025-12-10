import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../../config/firebase';
import { useShop } from '../../contexts/ShopContext';

const EmployeeLogin = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { shop, shopId, loading: shopLoading } = useShop();
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    name: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [redirecting, setRedirecting] = useState(false);

  // Check if user is already connected to a shop after login
  useEffect(() => {
    if (!shopLoading && shopId) {
      // User is already connected to a shop, redirect to dashboard
      setRedirecting(true);
      setTimeout(() => {
        navigate('/dashboard');
      }, 1000);
    }
  }, [shopId, shopLoading, navigate]);

  // Show redirect message if user is already connected
  if (redirecting || (!shopLoading && shopId)) {
    return (
      <div className="d-flex align-items-center justify-content-center bg-light min-vh-100">
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-md-6 col-lg-5">
              <div className="card shadow-lg border-success">
                <div className="card-body p-5 text-center">
                  <div className="text-success mb-4">
                    <i className="fas fa-check-circle fa-4x"></i>
                  </div>
                  <h4 className="text-success mb-3">Welcome Back!</h4>
                  <p className="text-muted mb-4">
                    You're already connected to <strong>{shop?.name || 'your shop'}</strong>. 
                    Redirecting to your dashboard...
                  </p>
                  <div className="d-flex justify-content-center mb-4">
                    <div className="spinner-border text-success" role="status">
                      <span className="visually-hidden">Loading...</span>
                    </div>
                  </div>
                  <Link to="/dashboard" className="btn btn-success">
                    Go to Dashboard Now
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        // Login existing employee
        await signInWithEmailAndPassword(auth, formData.email, formData.password);
      } else {
        // Register new employee
        if (formData.password !== formData.confirmPassword) {
          throw new Error('Passwords do not match');
        }
        if (formData.password.length < 6) {
          throw new Error('Password must be at least 6 characters');
        }
        await createUserWithEmailAndPassword(auth, formData.email, formData.password);
      }
      
      // Set employee flow flag
      sessionStorage.setItem('employeeFlow', 'true');
      
      // After successful login/registration, redirect to join-shop
      navigate('/join-shop');
    } catch (error) {
      console.error('Authentication error:', error);
      setError(error.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="d-flex align-items-center justify-content-center bg-light py-3 min-vh-100">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-12 col-md-8 col-lg-6 col-xl-5">
            <div className="card shadow-lg border-0 auth-card">
              <div className="card-body p-3 p-md-5">
                {/* Header */}
                <div className="text-center mb-4">
                  <div className="bg-success text-white rounded-circle d-inline-flex align-items-center justify-content-center mb-3" 
                       style={{width: '50px', height: '50px', fontSize: '1.3rem'}}>
                    <i className="fas fa-user-tie"></i>
                  </div>
                  <h3 className="fw-bold text-dark mb-2 responsive-heading" style={{fontSize: 'clamp(1.3rem, 4vw, 1.8rem)'}}>
                    {isLogin ? 'Employee Login' : 'Employee Registration'}
                  </h3>
                  <p className="text-muted responsive-text">
                    {isLogin ? 'Sign in to join your shop' : 'Create account to join your shop'}
                  </p>
                </div>

                {/* Toggle Buttons */}
                <div className="btn-group w-100 mb-4" role="group">
                  <button
                    type="button"
                    className={`btn ${isLogin ? 'btn-success' : 'btn-outline-success'} responsive-text`}
                    onClick={() => {
                      setIsLogin(true);
                      setError('');
                    }}
                  >
                    <i className="fas fa-sign-in-alt me-1"></i>
                    <span className="d-none d-sm-inline">Login</span>
                    <span className="d-inline d-sm-none">Login</span>
                  </button>
                  <button
                    type="button"
                    className={`btn ${!isLogin ? 'btn-success' : 'btn-outline-success'} responsive-text`}
                    onClick={() => {
                      setIsLogin(false);
                      setError('');
                    }}
                  >
                    <i className="fas fa-user-plus me-1"></i>
                    <span className="d-none d-sm-inline">Register</span>
                    <span className="d-inline d-sm-none">Register</span>
                  </button>
                </div>

                {error && (
                  <div className="alert alert-danger">
                    <i className="fas fa-exclamation-triangle me-2"></i>
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit}>
                  {!isLogin && (
                    <div className="mb-3">
                      <label htmlFor="name" className="form-label">
                        <i className="fas fa-user me-1"></i>
                        Full Name <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        id="name"
                        name="name"
                        value={formData.name}
                        onChange={handleInputChange}
                        required={!isLogin}
                        placeholder="Enter your full name"
                      />
                    </div>
                  )}

                  <div className="mb-3">
                    <label htmlFor="email" className="form-label">
                      <i className="fas fa-envelope me-1"></i>
                      Email Address <span className="text-danger">*</span>
                    </label>
                    <input
                      type="email"
                      className="form-control"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      required
                      placeholder="Enter your email"
                    />
                  </div>

                  <div className="mb-3">
                    <label htmlFor="password" className="form-label">
                      <i className="fas fa-lock me-1"></i>
                      Password <span className="text-danger">*</span>
                    </label>
                    <input
                      type="password"
                      className="form-control"
                      id="password"
                      name="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      required
                      placeholder="Enter your password"
                      minLength={6}
                    />
                  </div>

                  {!isLogin && (
                    <div className="mb-4">
                      <label htmlFor="confirmPassword" className="form-label">
                        <i className="fas fa-lock me-1"></i>
                        Confirm Password <span className="text-danger">*</span>
                      </label>
                      <input
                        type="password"
                        className="form-control"
                        id="confirmPassword"
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={handleInputChange}
                        required={!isLogin}
                        placeholder="Confirm your password"
                        minLength={6}
                      />
                    </div>
                  )}

                  <div className="d-grid gap-2 mb-4">
                    <button 
                      type="submit" 
                      className="btn btn-success btn-lg"
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                          {isLogin ? 'Signing In...' : 'Creating Account...'}
                        </>
                      ) : (
                        <>
                          <i className={`fas ${isLogin ? 'fa-sign-in-alt' : 'fa-user-plus'} me-2`}></i>
                          {isLogin ? 'Sign In' : 'Create Account'}
                        </>
                      )}
                    </button>
                  </div>
                </form>

                {/* Info */}
                <div className="alert alert-info">
                  <i className="fas fa-info-circle me-2"></i>
                  <strong>Next Step:</strong> After {isLogin ? 'signing in' : 'registration'}, you'll be able to enter your employee token to join your shop.
                </div>

                {/* Navigation Links */}
                <div className="text-center">
                  <p className="text-muted mb-2">
                    <Link to="/signup" className="text-decoration-none">
                      <i className="fas fa-arrow-left me-1"></i>
                      Back to Registration Options
                    </Link>
                  </p>
                  <p className="text-muted mb-0">
                    Shop Owner?{' '}
                    <Link to="/admin/login" className="text-decoration-none">
                      Owner Login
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

export default EmployeeLogin;