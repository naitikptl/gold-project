import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useShop } from '../contexts/ShopContext';

const ShopSelection = () => {
  const { currentUser } = useAuth();
  const { shop, shopId, userRole } = useShop();
  const navigate = useNavigate();
  const [selectedOption, setSelectedOption] = useState('');

  // If user already has a shop, redirect to dashboard
  useEffect(() => {
    if (shop && shopId) {
      console.log('User already has shop, redirecting to dashboard');
      navigate('/dashboard');
    }
  }, [shop, shopId, navigate]);

  const handleOptionSelect = (option) => {
    setSelectedOption(option);
    if (option === 'create') {
      navigate('/shop-setup');
    } else if (option === 'join') {
      navigate('/join-shop');
    }
  };

  // Loading state while checking shop connection
  if (!currentUser) {
    return (
      <div className="container mt-5">
        <div className="text-center">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-2">Loading...</p>
        </div>
      </div>
    );
  }

  // If user already has a shop, show redirect message instead of selection
  if (shop && shopId) {
    return (
      <div className="container mt-5">
        <div className="row justify-content-center">
          <div className="col-lg-6">
            <div className="card shadow-lg border-success">
              <div className="card-header bg-success text-white text-center">
                <h4 className="mb-0">
                  <i className="fas fa-check-circle me-2"></i>
                  Shop Connected
                </h4>
              </div>
              <div className="card-body text-center p-5">
                <div className="text-success mb-4">
                  <i className="fas fa-building fa-4x"></i>
                </div>
                <h5 className="text-success mb-3">Already Connected to Shop</h5>
                <p className="text-muted mb-4">
                  You're already connected to <strong>{shop.name}</strong> as a{userRole === 'owner' ? ' shop owner' : 'n employee'}. 
                  Click below to access your dashboard.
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
        <div className="col-lg-8">
          <div className="card shadow-lg">
            <div className="card-header bg-primary text-white text-center">
              <h3 className="mb-0">
                <i className="fas fa-store me-2"></i>
                Shop Setup
              </h3>
            </div>
            <div className="card-body">
              <div className="text-center mb-4">
                <h4>Welcome to Gold Shop Management System!</h4>
                <p className="text-muted">Choose how you want to get started:</p>
              </div>

              <div className="row g-4">
                {/* Create New Shop */}
                <div className="col-md-6">
                  <div 
                    className={`card h-100 cursor-pointer border-2 ${selectedOption === 'create' ? 'border-primary shadow' : 'border-light'}`}
                    onClick={() => handleOptionSelect('create')}
                    style={{ cursor: 'pointer', transition: 'all 0.3s ease' }}
                    onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
                    onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                  >
                    <div className="card-body text-center">
                      <div className="mb-3">
                        <i className="fas fa-plus-circle text-success" style={{ fontSize: '4rem' }}></i>
                      </div>
                      <h5 className="card-title text-success">Create New Shop</h5>
                      <p className="card-text text-muted">
                        Start fresh by setting up your own gold shop with complete control over settings and data.
                      </p>
                      <ul className="list-unstyled small text-muted">
                        <li><i className="fas fa-check text-success me-1"></i> Full shop ownership</li>
                        <li><i className="fas fa-check text-success me-1"></i> Complete control</li>
                        <li><i className="fas fa-check text-success me-1"></i> Custom settings</li>
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Join Existing Shop */}
                <div className="col-md-6">
                  <div 
                    className={`card h-100 cursor-pointer border-2 ${selectedOption === 'join' ? 'border-primary shadow' : 'border-light'}`}
                    onClick={() => handleOptionSelect('join')}
                    style={{ cursor: 'pointer', transition: 'all 0.3s ease' }}
                    onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
                    onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                  >
                    <div className="card-body text-center">
                      <div className="mb-3">
                        <i className="fas fa-users text-primary" style={{ fontSize: '4rem' }}></i>
                      </div>
                      <h5 className="card-title text-primary">Join Existing Shop</h5>
                      <p className="card-text text-muted">
                        Join an existing shop as an employee with an invitation code from the shop owner.
                      </p>
                      <ul className="list-unstyled small text-muted">
                        <li><i className="fas fa-check text-primary me-1"></i> Employee access</li>
                        <li><i className="fas fa-check text-primary me-1"></i> Shared workspace</li>
                        <li><i className="fas fa-check text-primary me-1"></i> Invitation required</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              <div className="text-center mt-4">
                <p className="text-muted small">
                  <i className="fas fa-info-circle me-1"></i>
                  You can change your shop association later in settings
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShopSelection;
