import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useShop } from '../../contexts/ShopContext';

const Login = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { shop, shopId } = useShop();

  // If user is already logged in and has a shop, redirect to dashboard
  useEffect(() => {
    if (currentUser && shopId) {
      navigate('/dashboard');
    }
  }, [currentUser, shopId, navigate]);
  return (
    <div className="d-flex align-items-center justify-content-center bg-light py-4" style={{minHeight: 'calc(100vh - 75px)'}}>
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-12 col-lg-10 col-xl-8">
            <div className="text-center mb-4 mb-md-5">
              <div className="bg-primary text-white rounded-circle d-inline-flex align-items-center justify-content-center mb-3" 
                   style={{width: '60px', height: '60px', fontSize: '1.5rem'}}>
                <i className="fas fa-sign-in-alt"></i>
              </div>
              <h1 className="fw-bold text-dark mb-2 responsive-heading">Welcome to Gold Shop Manager</h1>
              <p className="text-muted responsive-text">Please select your login type to continue</p>
            </div>

            <div className="row g-3 g-md-4">
              {/* Shop Owner Login */}
              <div className="col-12 col-md-6">
                <div className="card shadow-lg border-0 h-100 responsive-card">
                  <div className="card-body p-3 p-md-5 text-center">
                    <div className="bg-warning text-dark rounded-circle d-inline-flex align-items-center justify-content-center mb-3 mb-md-4" 
                         style={{width: '60px', height: '60px', fontSize: '1.8rem'}}>
                      <i className="fas fa-crown"></i>
                    </div>
                    
                    <h4 className="fw-bold mb-3 text-warning responsive-heading" style={{fontSize: 'clamp(1.2rem, 3vw, 1.5rem)'}}>Shop Owner</h4>
                    <p className="text-muted mb-3 mb-md-4 responsive-text">
                      Access your shop dashboard, manage employees, create bills, and monitor business analytics.
                    </p>
                    
                    <ul className="list-unstyled text-start mb-3 mb-md-4">
                      <li className="mb-2">
                        <i className="fas fa-check text-success me-2"></i>
                        <span className="responsive-text">Full shop management</span>
                      </li>
                      <li className="mb-2">
                        <i className="fas fa-check text-success me-2"></i>
                        <span className="responsive-text">Employee token creation</span>
                      </li>
                      <li className="mb-2">
                        <i className="fas fa-check text-success me-2"></i>
                        <span className="responsive-text">Business analytics</span>
                      </li>
                      <li className="mb-2">
                        <i className="fas fa-check text-success me-2"></i>
                        <span className="responsive-text">Complete control</span>
                      </li>
                    </ul>
                    
                    <div className="d-grid gap-2">
                      <Link to="/admin/login" className="btn btn-warning btn-lg">
                        <i className="fas fa-sign-in-alt me-2"></i>
                        Owner Login
                      </Link>
                      <Link to="/admin/register" className="btn btn-outline-warning">
                        <i className="fas fa-user-plus me-1"></i>
                        Register New Shop
                      </Link>
                    </div>
                  </div>
                </div>
              </div>

              {/* Employee Login */}
              <div className="col-12 col-md-6">
                <div className="card shadow-lg border-0 h-100 responsive-card">
                  <div className="card-body p-3 p-md-5 text-center">
                    <div className="bg-success text-white rounded-circle d-inline-flex align-items-center justify-content-center mb-3 mb-md-4" 
                         style={{width: '60px', height: '60px', fontSize: '1.8rem'}}>
                      <i className="fas fa-user-tie"></i>
                    </div>
                    
                    <h4 className="fw-bold mb-3 text-success responsive-heading" style={{fontSize: 'clamp(1.2rem, 3vw, 1.5rem)'}}>Employee</h4>
                    <p className="text-muted mb-3 mb-md-4 responsive-text">
                      Join your shop with an employee token and access features assigned by your shop owner.
                    </p>
                    
                    <ul className="list-unstyled text-start mb-3 mb-md-4">
                      <li className="mb-2">
                        <i className="fas fa-check text-success me-2"></i>
                        <span className="responsive-text">Permission-based access</span>
                      </li>
                      <li className="mb-2">
                        <i className="fas fa-check text-success me-2"></i>
                        <span className="responsive-text">Create bills (if allowed)</span>
                      </li>
                      <li className="mb-2">
                        <i className="fas fa-check text-success me-2"></i>
                        <span className="responsive-text">View customers (if allowed)</span>
                      </li>
                      <li className="mb-2">
                        <i className="fas fa-check text-success me-2"></i>
                        <span className="responsive-text">Easy token joining</span>
                      </li>
                    </ul>
                    
                    <div className="d-grid gap-2">
                      <Link to="/employee-login" className="btn btn-success btn-lg">
                        <i className="fas fa-sign-in-alt me-2"></i>
                        Employee Login
                      </Link>
                      <Link to="/join-shop" className="btn btn-outline-success">
                        <i className="fas fa-key me-1"></i>
                        Join with Token
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Additional Info */}
            <div className="row mt-4 mt-md-5">
              <div className="col-12">
                <div className="card border-0 bg-light">
                  <div className="card-body text-center py-3 py-md-4">
                    <h5 className="text-muted mb-3 responsive-heading" style={{fontSize: 'clamp(1rem, 2.5vw, 1.25rem)'}}>Need Help?</h5>
                    <p className="text-muted mb-3 responsive-text">
                      <strong>Shop Owners:</strong> Register your shop and create employee tokens for your staff.<br/>
                      <strong>Employees:</strong> Get your token from your shop owner and join the workspace.
                    </p>
                    <div className="row g-2">
                      <div className="col-12 col-md-6">
                        <div className="alert alert-info mb-0">
                          <i className="fas fa-info-circle me-2"></i>
                          <strong>New to the system?</strong> Start by registering as a shop owner.
                        </div>
                      </div>
                      <div className="col-12 col-md-6">
                        <div className="alert alert-warning mb-0">
                          <i className="fas fa-exclamation-triangle me-2"></i>
                          <strong>Employee?</strong> Contact your shop owner for login details.
                        </div>
                      </div>
                    </div>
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

export default Login;