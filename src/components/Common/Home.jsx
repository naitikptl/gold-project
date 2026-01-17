import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const Home = () => {
  const { currentUser } = useAuth();

  return (
    <div className="home-page">
      {/* Hero Section */}
      <section className="hero-section position-relative overflow-hidden">
        <div className="hero-gradient"></div>
        <div className="hero-pattern"></div>
        <div className="container-fluid px-2 px-md-4 position-relative">
          <div className="row align-items-center hero-height">
            <div className="col-12 col-lg-6 py-4 py-lg-5">
              <div className="hero-content">
                <div className="hero-badge mb-3 mb-md-4">
                  <i className="fas fa-gem me-2"></i>
                  <span className="responsive-text">Premium Gold Management</span>
                </div>
                <h1 className="hero-title fw-bold mb-4 mb-md-5 responsive-heading">
                  Gold Shop Management 
                  <span className="text-gradient">System</span>
                </h1>
                <p className="hero-subtitle lead mb-4 mb-md-5 responsive-text">
                  Streamline your gold business with our comprehensive billing system. 
                  Create digital bills, track customers, and manage your inventory efficiently.
                </p>
                <div className="hero-stats mb-4 mb-md-5">
                  <div className="row text-center">
                    <div className="col-4">
                      <div className="stat-item">
                        <div className="stat-number">100+</div>
                        <div className="stat-label responsive-text">Happy Shops</div>
                      </div>
                    </div>
                    <div className="col-4">
                      <div className="stat-item">
                        <div className="stat-number">1000+</div>
                        <div className="stat-label responsive-text">Bills Created</div>
                      </div>
                    </div>
                    <div className="col-4">
                      <div className="stat-item">
                        <div className="stat-number">24/7</div>
                        <div className="stat-label responsive-text">Support</div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="hero-buttons">
                  {!currentUser ? (
                    <div className="d-flex flex-column flex-sm-row gap-3 justify-content-center justify-content-lg-start">
                      <Link to="/signup" className="btn btn-hero-primary btn-lg px-4 py-3">
                        <i className="fas fa-rocket me-2"></i>
                        <span className="responsive-text">Get Started Free</span>
                      </Link>
                      <Link to="/login" className="btn btn-hero-secondary btn-lg px-4 py-3">
                        <i className="fas fa-sign-in-alt me-2"></i>
                        <span className="responsive-text">Login</span>
                      </Link>
                    </div>
                  ) : (
                    <div className="d-flex flex-column flex-sm-row gap-3 justify-content-center justify-content-lg-start">
                      <Link to="/dashboard" className="btn btn-hero-primary btn-lg px-4 py-3">
                        <i className="fas fa-tachometer-alt me-2"></i>
                        <span className="responsive-text">Go to Dashboard</span>
                      </Link>
                      <Link to="/new-bill" className="btn btn-hero-secondary btn-lg px-4 py-3">
                        <i className="fas fa-plus me-2"></i>
                        <span className="responsive-text">Create New Bill</span>
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="col-12 col-lg-6 text-center py-4 py-lg-5 d-none d-lg-block">
              <div className="hero-visual">
                <div className="floating-elements">
                  <div className="floating-gem floating-gem-1">
                    <i className="fas fa-gem"></i>
                  </div>
                  <div className="floating-gem floating-gem-2">
                    <i className="fas fa-coins"></i>
                  </div>
                  <div className="floating-gem floating-gem-3">
                    <i className="fas fa-receipt"></i>
                  </div>
                </div>
                <div className="hero-main-icon text-warning">
                  <i className="fas fa-gem"></i>
                </div>
                <div className="hero-rings">
                  <div className="ring ring-1"></div>
                  <div className="ring ring-2"></div>
                  <div className="ring ring-3"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features-section py-5">
        <div className="container-fluid px-4">
          <div className="row text-center mb-5">
            <div className="col">
              <h2 className="fw-bold mb-3">Key Features</h2>
              <p className="text-muted">Everything you need to manage your gold business</p>
            </div>
          </div>
          
          <div className="row g-4">
            <div className="col-md-4">
              <div className="card h-100 shadow-sm">
                <div className="card-body text-center">
                  <i className="fas fa-receipt text-primary mb-3" style={{fontSize: '3rem'}}></i>
                  <h5 className="card-title">Digital Billing</h5>
                  <p className="card-text">
                    Create professional digital bills with customer information and gold item details.
                  </p>
                </div>
              </div>
            </div>
            
            <div className="col-md-4">
              <div className="card h-100 shadow-sm">
                <div className="card-body text-center">
                  <i className="fas fa-qrcode text-primary mb-3" style={{fontSize: '3rem'}}></i>
                  <h5 className="card-title">QR Code Integration</h5>
                  <p className="card-text">
                    Generate QR codes on receipts for easy customer tracking and history access.
                  </p>
                </div>
              </div>
            </div>
            
            <div className="col-md-4">
              <div className="card h-100 shadow-sm">
                <div className="card-body text-center">
                  <i className="fas fa-users text-primary mb-3" style={{fontSize: '3rem'}}></i>
                  <h5 className="card-title">Customer Management</h5>
                  <p className="card-text">
                    Search customers by phone number and track their purchase history.
                  </p>
                </div>
              </div>
            </div>
            
            <div className="col-md-4">
              <div className="card h-100 shadow-sm">
                <div className="card-body text-center">
                  <i className="fas fa-weight text-primary mb-3" style={{fontSize: '3rem'}}></i>
                  <h5 className="card-title">Weight & Price Tracking</h5>
                  <p className="card-text">
                    Track gold weight, prices, and calculate totals automatically.
                  </p>
                </div>
              </div>
            </div>
            
            <div className="col-md-4">
              <div className="card h-100 shadow-sm">
                <div className="card-body text-center">
                  <i className="fas fa-print text-primary mb-3" style={{fontSize: '3rem'}}></i>
                  <h5 className="card-title">Print Receipts</h5>
                  <p className="card-text">
                    Generate printable receipts for customers with all purchase details.
                  </p>
                </div>
              </div>
            </div>
            
            <div className="col-md-4">
              <div className="card h-100 shadow-sm">
                <div className="card-body text-center">
                  <i className="fas fa-cloud text-primary mb-3" style={{fontSize: '3rem'}}></i>
                  <h5 className="card-title">Cloud Storage</h5>
                  <p className="card-text">
                    Secure cloud-based storage with Firebase for all your business data.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Call to Action */}
      {!currentUser ? (
        <section className="cta-section bg-light py-5">
          <div className="container-fluid text-center px-4">
            <h3 className="fw-bold mb-3">Ready to Get Started?</h3>
            <p className="text-muted mb-4">
              Join thousands of gold shop owners who trust our system
            </p>
            <Link to="/signup" className="btn btn-primary btn-lg">
              Create Your Account
            </Link>
          </div>
        </section>
      ) : (
        <section className="user-cta-section bg-success text-white py-5">
          <div className="container-fluid text-center px-4">
            <h3 className="fw-bold mb-3">
              <i className="fas fa-user-check me-2"></i>
              Welcome Back!
            </h3>
            <p className="mb-4">
              You're logged in and ready to manage your gold business. Access your dashboard or start creating bills.
            </p>
            <div className="row justify-content-center">
              <div className="col-md-6">
                <Link to="/dashboard" className="btn btn-light btn-lg me-3">
                  <i className="fas fa-tachometer-alt me-1"></i>
                  Go to Dashboard
                </Link>
                <Link to="/new-bill" className="btn btn-outline-light btn-lg">
                  <i className="fas fa-plus me-1"></i>
                  Create Bill
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default Home;
