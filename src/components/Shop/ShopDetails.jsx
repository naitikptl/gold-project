import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useShop } from '../../contexts/ShopContext';
import { useAuth } from '../../contexts/AuthContext';
import { generateInviteCode } from '../../services/shopService';

const ShopDetails = () => {
  const { shop, shopId } = useShop();
  const { currentUser } = useAuth();
  const [inviteCode, setInviteCode] = useState('');
  const [loadingInvite, setLoadingInvite] = useState(false);

  const handleGenerateInviteCode = async () => {
    try {
      setLoadingInvite(true);
      const code = await generateInviteCode(shopId);
      setInviteCode(code);
    } catch (error) {
      console.error('Error generating invite code:', error);
      alert('Failed to generate invite code');
    } finally {
      setLoadingInvite(false);
    }
  };

  const copyInviteCode = () => {
    navigator.clipboard.writeText(inviteCode).then(() => {
      alert('Invite code copied to clipboard!');
    }).catch(() => {
      alert('Failed to copy code');
    });
  };

  if (!shop) {
    return (
      <div className="container py-5">
        <div className="text-center">
          <div className="alert alert-warning">
            <h4>No Shop Found</h4>
            <p>You don't seem to be associated with any shop.</p>
            <Link to="/shop-selection" className="btn btn-primary">
              Set Up Shop
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isOwner = shop.ownerId === currentUser?.uid;

  return (
    <div className="container py-4">
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <div className="card shadow-lg">
            <div className="card-header bg-primary text-white">
              <div className="d-flex justify-content-between align-items-center">
                <h4 className="mb-0">
                  <i className="fas fa-store me-2"></i>
                  Shop Details
                </h4>
                {isOwner && (
                  <span className="badge bg-warning">
                    <i className="fas fa-crown me-1"></i>
                    Owner
                  </span>
                )}
              </div>
            </div>
            <div className="card-body">
              {/* Shop Information */}
              <div className="row mb-4">
                <div className="col-md-6">
                  <h6 className="text-muted mb-2">Shop Name</h6>
                  <p className="h5 mb-3">{shop.name || 'N/A'}</p>
                  
                  <h6 className="text-muted mb-2">Phone Number</h6>
                  <p className="mb-3">
                    <i className="fas fa-phone me-2 text-muted"></i>
                    {shop.phoneNumber || 'N/A'}
                  </p>
                  
                  {shop.email && (
                    <>
                      <h6 className="text-muted mb-2">Email</h6>
                      <p className="mb-3">
                        <i className="fas fa-envelope me-2 text-muted"></i>
                        {shop.email}
                      </p>
                    </>
                  )}
                </div>
                <div className="col-md-6">
                  <h6 className="text-muted mb-2">Address</h6>
                  <p className="mb-3">
                    <i className="fas fa-map-marker-alt me-2 text-muted"></i>
                    {shop.address || 'N/A'}
                  </p>
                  
                  {shop.gstin && (
                    <>
                      <h6 className="text-muted mb-2">GSTIN</h6>
                      <p className="mb-3">
                        <i className="fas fa-file-invoice me-2 text-muted"></i>
                        {shop.gstin}
                      </p>
                    </>
                  )}
                  
                  <h6 className="text-muted mb-2">Shop ID</h6>
                  <p className="small text-muted font-monospace">
                    {shopId}
                  </p>
                </div>
              </div>

              {/* Owner Actions */}
              {isOwner && (
                <div className="border rounded p-3 bg-light mb-4">
                  <h6 className="text-primary mb-3">
                    <i className="fas fa-user-cog me-2"></i>
                    Owner Actions
                  </h6>
                  
                  <div className="row g-3">
                    <div className="col-md-6">
                      <h6 className="small text-muted mb-2">Invite Employees</h6>
                      {!inviteCode ? (
                        <button 
                          className="btn btn-outline-primary w-100"
                          onClick={handleGenerateInviteCode}
                          disabled={loadingInvite}
                        >
                          {loadingInvite ? (
                            <>
                              <span className="spinner-border spinner-border-sm me-2"></span>
                              Generating...
                            </>
                          ) : (
                            <>
                              <i className="fas fa-key me-2"></i>
                              Generate Invite Code
                            </>
                          )}
                        </button>
                      ) : (
                        <div>
                          <div className="input-group">
                            <input 
                              type="text" 
                              className="form-control font-monospace text-center"
                              value={inviteCode}
                              readOnly
                              style={{ letterSpacing: '2px' }}
                            />
                            <button 
                              className="btn btn-outline-secondary"
                              onClick={copyInviteCode}
                            >
                              <i className="fas fa-copy"></i>
                            </button>
                          </div>
                          <small className="text-muted">Share this code with employees</small>
                        </div>
                      )}
                    </div>
                    <div className="col-md-6">
                      <h6 className="small text-muted mb-2">Edit Shop</h6>
                      <Link to="/shop-setup" className="btn btn-outline-secondary w-100">
                        <i className="fas fa-edit me-2"></i>
                        Edit Shop Details
                      </Link>
                    </div>
                  </div>
                </div>
              )}

              {/* Quick Actions */}
              <div className="row g-2">
                <div className="col-md-3">
                  <Link to="/dashboard" className="btn btn-primary w-100">
                    <i className="fas fa-tachometer-alt me-1"></i>
                    Dashboard
                  </Link>
                </div>
                <div className="col-md-3">
                  <Link to="/new-bill" className="btn btn-success w-100">
                    <i className="fas fa-plus me-1"></i>
                    New Bill
                  </Link>
                </div>
                <div className="col-md-3">
                  <Link to="/customers" className="btn btn-info w-100">
                    <i className="fas fa-users me-1"></i>
                    Customers
                  </Link>
                </div>
                <div className="col-md-3">
                  <Link to="/my-bills" className="btn btn-secondary w-100">
                    <i className="fas fa-receipt me-1"></i>
                    All Bills
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShopDetails;
