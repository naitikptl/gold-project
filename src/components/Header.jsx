import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useShop } from '../contexts/ShopContext';

const Header = () => {
  const { currentUser, logout } = useAuth();
  const { shop, userRole, permissions } = useShop();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/');
    } catch (error) {
      console.error('Failed to log out:', error);
    }
  };

  // Helper function to check if user has permission
  const hasPermission = (permission) => {
    if (userRole === 'owner') return true;
    return permissions.includes(permission) || permissions.includes('all');
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-dark">
      <div className="container-fluid px-2 px-md-4">
        <Link className="navbar-brand fw-bold text-white responsive-text" to="/">
          <i className="fas fa-gem text-warning me-2"></i>
          <span className="d-none d-sm-inline">Gold Shop Manager</span>
          <span className="d-inline d-sm-none">GSM</span>
        </Link>

        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarNav"
          aria-controls="navbarNav"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="collapse navbar-collapse" id="navbarNav">
          {currentUser ? (
            <>
              <ul className="navbar-nav me-auto">
                <li className="nav-item">
                  <Link className="nav-link" to="/">
                    <i className="fas fa-home me-1"></i>
                    Home
                  </Link>
                </li>
                <li className="nav-item">
                  <Link className="nav-link" to="/dashboard">
                    <i className="fas fa-tachometer-alt me-1"></i>
                    Dashboard
                  </Link>
                </li>
                {hasPermission('create_bills') && (
                  <li className="nav-item">
                    <Link className="nav-link" to="/new-bill">
                      <i className="fas fa-plus me-1"></i>
                      New Bill
                    </Link>
                  </li>
                )}
                {hasPermission('view_bills') && (
                  <li className="nav-item">
                    <Link className="nav-link" to="/my-bills">
                      <i className="fas fa-file-invoice me-1"></i>
                      My Bills
                    </Link>
                  </li>
                )}
                {hasPermission('view_customers') && (
                  <li className="nav-item">
                    <Link className="nav-link" to="/customers">
                      <i className="fas fa-users me-1"></i>
                      Customers
                    </Link>
                  </li>
                )}
                {hasPermission('scan_qr') && (
                  <li className="nav-item">
                    <Link className="nav-link" to="/scan-qr">
                      <i className="fas fa-qrcode me-1"></i>
                      Scan QR
                    </Link>
                  </li>
                )}
              </ul>

              <ul className="navbar-nav ms-auto">
                <li className="nav-item dropdown">
                  <a
                    className="nav-link dropdown-toggle d-flex align-items-center"
                    href="#"
                    id="navbarDropdown"
                    role="button"
                    data-bs-toggle="dropdown"
                    aria-expanded="false"
                  >
                    <i className="fas fa-user me-1"></i>
                    <span className="responsive-text d-none d-md-inline">{currentUser.email}</span>
                    <span className="responsive-text d-inline d-md-none">Account</span>
                    {userRole && (
                      <span className={`badge ms-2 ${userRole === 'owner' ? 'bg-warning' : 'bg-info'}`} style={{fontSize: '0.7rem'}}>
                        {userRole}
                      </span>
                    )}
                  </a>
                  <ul className="dropdown-menu dropdown-menu-end">
                    {userRole === 'owner' && (
                      <>
                        <li>
                          <Link className="dropdown-item" to="/shop-details">
                            <i className="fas fa-store me-2"></i>
                            Shop Details
                          </Link>
                        </li>
                        <li><hr className="dropdown-divider" /></li>
                      </>
                    )}
                    {userRole === 'employee' && shop && (
                      <>
                        <li>
                          <span className="dropdown-item-text">
                            <i className="fas fa-building me-2"></i>
                            <strong>Shop:</strong> {shop.name}
                          </span>
                        </li>
                        <li><hr className="dropdown-divider" /></li>
                      </>
                    )}
                    <li>
                      <button
                        className="dropdown-item text-danger"
                        onClick={handleLogout}
                      >
                        <i className="fas fa-sign-out-alt me-2"></i>
                        Logout
                      </button>
                    </li>
                  </ul>
                </li>
              </ul>
            </>
          ) : (
            <ul className="navbar-nav ms-auto">
              <li className="nav-item">
                <Link className="nav-link" to="/">
                  <i className="fas fa-home me-1"></i>
                  Home
                </Link>
              </li>
              <li className="nav-item">
                <Link className="nav-link" to="/login">
                  <i className="fas fa-sign-in-alt me-1"></i>
                  Login
                </Link>
              </li>
              <li className="nav-item">
                <Link 
                  className="nav-link btn btn-outline-light rounded px-3 ms-2" 
                  to="/signup"
                >
                  <i className="fas fa-user-plus me-1"></i>
                  Sign Up
                </Link>
              </li>
            </ul>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Header;
