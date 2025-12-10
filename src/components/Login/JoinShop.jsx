import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useShop } from '../../contexts/ShopContext';
import { joinShopWithCode } from '../../services/shopService';

const JoinShop = () => {
  const { currentUser } = useAuth();
  const { shop, shopId, refreshShopData } = useShop();
  const navigate = useNavigate();
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Check if user is already connected to a shop
  useEffect(() => {
    if (currentUser && shopId) {
      // User is already connected to a shop, redirect to dashboard
      navigate('/dashboard');
    }
  }, [currentUser, shopId, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) {
      setError('You must be logged in to join a shop');
      return;
    }

    if (!inviteCode.trim()) {
      setError('Please enter an invitation code or employee token');
      return;
    }

    setLoading(true);
    setError('');

    try {
      console.log('Joining shop with code:', inviteCode);
      const result = await joinShopWithCode(inviteCode, currentUser.uid);
      console.log('Successfully joined shop:', result);
      
      // Refresh shop data to update context
      if (refreshShopData) {
        await refreshShopData();
      }
      
      // Clear employee flow session flag
      sessionStorage.removeItem('employeeFlow');
      
      // Redirect to dashboard
      navigate('/dashboard');
    } catch (error) {
      console.error('Error joining shop:', error);
      setError(error.message || 'Failed to join shop. Please check your invitation code or employee token.');
    } finally {
      setLoading(false);
    }
  };

  // Show loading if we're checking shop connection
  if (currentUser && shopId) {
    return (
      <div className="container mt-5">
        <div className="row justify-content-center">
          <div className="col-lg-6">
            <div className="card shadow-lg">
              <div className="card-body text-center p-5">
                <div className="spinner-border text-primary mb-3" role="status">
                  <span className="visually-hidden">Loading...</span>
                </div>
                <h5>Redirecting to Dashboard</h5>
                <p className="text-muted">You're already connected to {shop?.name || 'a shop'}.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show message if user is already connected to a shop
  if (shop) {
    return (
      <div className="container mt-5">
        <div className="row justify-content-center">
          <div className="col-lg-6">
            <div className="card shadow-lg border-success">
              <div className="card-header bg-success text-white text-center">
                <h4 className="mb-0">
                  <i className="fas fa-check-circle me-2"></i>
                  Already Connected
                </h4>
              </div>
              <div className="card-body text-center p-5">
                <div className="text-success mb-4">
                  <i className="fas fa-building fa-4x"></i>
                </div>
                <h5 className="text-success mb-3">Shop Connection Active</h5>
                <p className="text-muted mb-4">
                  You're already connected to <strong>{shop.name}</strong>. 
                  You can access your dashboard to start working.
                </p>
                
                <div className="d-grid gap-2">
                  <Link to="/dashboard" className="btn btn-success btn-lg">
                    <i className="fas fa-tachometer-alt me-2"></i>
                    Go to Dashboard
                  </Link>
                  <Link to="/" className="btn btn-outline-secondary">
                    <i className="fas fa-home me-2"></i>
                    Back to Home
                  </Link>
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
        <div className="col-lg-6">
          <div className="card shadow-lg">
            <div className="card-header bg-primary text-white text-center">
              <h3 className="mb-0">
                <i className="fas fa-users me-2"></i>
                Join Shop
              </h3>
              <p className="mb-0 mt-2 opacity-75">
                Enter your shop invitation code or employee token
              </p>
            </div>
            <div className="card-body">
              <div className="text-center mb-4">
                <i className="fas fa-handshake text-primary mb-3" style={{ fontSize: '4rem' }}></i>
                <h5>Enter Employee Token</h5>
                <p className="text-muted">
                  Enter the employee token provided by your shop owner to join their shop.
                </p>
                {currentUser && (
                  <div className="alert alert-success">
                    <i className="fas fa-check-circle me-2"></i>
                    Logged in as: <strong>{currentUser.email}</strong>
                  </div>
                )}
              </div>

              {error && (
                <div className="alert alert-danger">
                  <i className="fas fa-exclamation-triangle me-2"></i>
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="mb-4">
                  <label htmlFor="inviteCode" className="form-label">
                    <i className="fas fa-key me-1"></i>
                    Employee Token <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control form-control-lg text-center"
                    id="inviteCode"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value.trim().toUpperCase())}
                    placeholder="Enter employee token (e.g., EMP-XYZ12345)"
                    style={{ letterSpacing: '1px', fontFamily: 'monospace' }}
                    required
                  />
                  <div className="form-text">
                    <i className="fas fa-info-circle me-1"></i>
                    Employee tokens start with "EMP-" and are provided by your shop owner.
                  </div>
                </div>

                <div className="d-grid gap-2">
                  <button 
                    type="submit" 
                    className="btn btn-primary btn-lg"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                        Joining Shop...
                      </>
                    ) : (
                      <>
                        <i className="fas fa-sign-in-alt me-2"></i>
                        Join Shop
                      </>
                    )}
                  </button>
                  
                  <Link to="/employee-login" className="btn btn-outline-secondary">
                    <i className="fas fa-arrow-left me-2"></i>
                    Back to Employee Login
                  </Link>
                </div>
              </form>

              <hr className="my-4" />

              <div className="text-center">
                <h6 className="text-muted">Don't have an employee token?</h6>
                <p className="small text-muted mb-3">
                  Contact your shop owner to get an employee token.
                </p>
                <Link to="/signup" className="btn btn-success">
                  <i className="fas fa-arrow-left me-1"></i>
                  Back to Registration Options
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default JoinShop;