import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { joinShopWithCode } from '../services/shopService';

const JoinShop = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) {
      setError('You must be logged in to join a shop');
      return;
    }

    if (!inviteCode.trim()) {
      setError('Please enter an invitation code');
      return;
    }

    setLoading(true);
    setError('');

    try {
      console.log('Joining shop with code:', inviteCode);
      await joinShopWithCode(inviteCode, currentUser.uid);
      console.log('Successfully joined shop');
      
      // Navigate to dashboard after successful join
      navigate('/dashboard');
    } catch (error) {
      console.error('Error joining shop:', error);
      setError(error.message || 'Failed to join shop. Please check your invitation code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mt-5">
      <div className="row justify-content-center">
        <div className="col-lg-6">
          <div className="card shadow-lg">
            <div className="card-header bg-primary text-white text-center">
              <h3 className="mb-0">
                <i className="fas fa-users me-2"></i>
                Join Existing Shop
              </h3>
            </div>
            <div className="card-body">
              <div className="text-center mb-4">
                <i className="fas fa-handshake text-primary mb-3" style={{ fontSize: '4rem' }}></i>
                <h5>Enter Invitation Code</h5>
                <p className="text-muted">
                  Ask your shop owner for an invitation code to join their shop as an employee.
                </p>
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
                    Invitation Code <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control form-control-lg text-center"
                    id="inviteCode"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                    placeholder="Enter invitation code"
                    style={{ letterSpacing: '2px', fontFamily: 'monospace' }}
                    required
                  />
                  <div className="form-text">
                    <i className="fas fa-info-circle me-1"></i>
                    Invitation codes are usually 6-8 characters long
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
                  
                  <Link to="/shop-selection" className="btn btn-outline-secondary">
                    <i className="fas fa-arrow-left me-2"></i>
                    Back to Options
                  </Link>
                </div>
              </form>

              <hr className="my-4" />

              <div className="text-center">
                <h6 className="text-muted">Don't have an invitation code?</h6>
                <p className="small text-muted mb-3">
                  Contact your shop owner to get an invitation code, or create your own shop instead.
                </p>
                <Link to="/shop-setup" className="btn btn-success">
                  <i className="fas fa-plus me-1"></i>
                  Create New Shop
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
