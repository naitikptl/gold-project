import React from 'react';
import { Link } from 'react-router-dom';

const SignUpNew = () => {
  return (
    <div className="d-flex align-items-center justify-content-center bg-light py-4" style={{minHeight: 'calc(100vh - 75px)'}}>
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-6 col-lg-5">
            <div className="card shadow-lg border-0">
              <div className="card-body p-5">
                {/* Header */}
                <div className="text-center mb-4">
                  <div className="bg-primary text-white rounded-circle d-inline-flex align-items-center justify-content-center mb-3" 
                       style={{width: '60px', height: '60px'}}>
                    <i className="fas fa-store fa-2x"></i>
                  </div>
                  <h3 className="fw-bold text-dark mb-2">Create Your Shop Account</h3>
                  <p className="text-muted">Register as a shop owner to get started</p>
                </div>

                {/* Shop Owner Registration */}
                <div className="text-center mb-4">
                  <div className="card bg-primary text-white">
                    <div className="card-body py-4">
                      <div className="row align-items-center">
                        <div className="col-3">
                          <i className="fas fa-crown fa-3x opacity-75"></i>
                        </div>
                        <div className="col-9 text-start">
                          <h5 className="mb-1">Shop Owner Registration</h5>
                          <p className="mb-0 small opacity-75">
                            Full control over your shop, manage employees, and access analytics
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Registration Button */}
                <Link 
                  to="/admin/register" 
                  className="btn btn-primary btn-lg w-100 mb-4"
                >
                  <i className="fas fa-user-plus me-2"></i>
                  Register as Shop Owner
                </Link>

                {/* Features */}
                <div className="row text-center mb-4">
                  <div className="col-12 mb-3">
                    <h6 className="text-muted mb-3">What you get as a shop owner:</h6>
                  </div>
                  <div className="col-6 mb-2">
                    <i className="fas fa-chart-bar text-primary me-2"></i>
                    <span className="small">Business Analytics</span>
                  </div>
                  <div className="col-6 mb-2">
                    <i className="fas fa-users text-primary me-2"></i>
                    <span className="small">Employee Management</span>
                  </div>
                  <div className="col-6 mb-2">
                    <i className="fas fa-key text-primary me-2"></i>
                    <span className="small">Generate Employee Tokens</span>
                  </div>
                  <div className="col-6 mb-2">
                    <i className="fas fa-cog text-primary me-2"></i>
                    <span className="small">Shop Settings</span>
                  </div>
                </div>

                {/* Employee Section */}
                <div className="border-top pt-4">
                  <h6 className="text-center text-muted mb-3">
                    <i className="fas fa-user-tie me-2"></i>
                    Are you an employee?
                  </h6>
                  <p className="text-center text-muted small mb-3">
                    If your shop owner gave you an employee token, use it to join:
                  </p>
                  <Link 
                    to="/employee-login" 
                    className="btn btn-outline-success w-100"
                  >
                    <i className="fas fa-ticket-alt me-2"></i>
                    Join Shop with Employee Token
                  </Link>
                </div>

                {/* Login Link */}
                <div className="text-center mt-4">
                  <p className="text-muted mb-0">
                    Already have an account?{' '}
                    <Link to="/login" className="text-decoration-none">
                      Sign in here
                    </Link>
                    {' | '}
                    <Link to="/admin/login" className="text-decoration-none">
                      Owner Login
                    </Link>
                  </p>
                </div>
              </div>
            </div>

            {/* Info Card */}
            <div className="card mt-4 bg-info text-white">
              <div className="card-body text-center py-3">
                <h6 className="mb-2">
                  <i className="fas fa-info-circle me-2"></i>
                  Different Account Types
                </h6>
                <div className="row text-center small">
                  <div className="col-6">
                    <i className="fas fa-crown d-block mb-1"></i>
                    <strong>Shop Owner</strong>
                    <br />Full Access
                  </div>
                  <div className="col-6">
                    <i className="fas fa-user-tie d-block mb-1"></i>
                    <strong>Employee</strong>
                    <br />Limited Access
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

export default SignUpNew;