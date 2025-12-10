import React from 'react';
import AdminGoldRates from './AdminGoldRates';
import { useAuth } from '../contexts/AuthContext';
import { useShop } from '../contexts/ShopContext';

const GoldRatesPage = () => {
  const { currentUser } = useAuth();
  const { shop, shopId } = useShop();

  if (!currentUser) {
    return (
      <div className="container mt-5">
        <div className="alert alert-warning">
          Please log in to manage gold rates.
        </div>
      </div>
    );
  }

  if (!shopId) {
    return (
      <div className="container mt-5">
        <div className="alert alert-info">
          Please set up your shop first to manage gold rates.
        </div>
      </div>
    );
  }

  return (
    <div className="container mt-4">
      {/* Page Header */}
      <div className="row mb-4">
        <div className="col">
          <div className="d-flex justify-content-between align-items-center">
            <div>
              <h2 className="mb-1">
                <i className="fas fa-coins text-warning me-2"></i>
                Gold Rate Management
              </h2>
              <p className="text-muted mb-0">
                Update your shop's daily gold rates for accurate billing
              </p>
            </div>
            <div className="text-end">
              <span className="badge bg-light text-dark fs-6">
                {shop?.name || 'Your Shop'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="row">
        <div className="col-lg-8 mx-auto">
          <AdminGoldRates />
        </div>
      </div>

      {/* Help Section */}
      <div className="row mt-4">
        <div className="col-lg-8 mx-auto">
          <div className="card border-0 bg-light">
            <div className="card-body">
              <h6 className="text-primary mb-3">
                <i className="fas fa-question-circle me-2"></i>
                How to Update Gold Rates
              </h6>
              
              <div className="row">
                <div className="col-md-6">
                  <h6 className="text-dark">📅 Daily Updates</h6>
                  <ul className="text-muted small mb-3">
                    <li>Check rates every morning before opening</li>
                    <li>Update rates based on market conditions</li>
                    <li>Keep rates competitive with local market</li>
                  </ul>
                </div>
                
                <div className="col-md-6">
                  <h6 className="text-dark">💡 Rate Setting Tips</h6>
                  <ul className="text-muted small mb-3">
                    <li>Consider making charges separately</li>
                    <li>Factor in local taxes and margins</li>
                    <li>Monitor international gold prices</li>
                  </ul>
                </div>
              </div>
              
              <div className="alert alert-info mb-0">
                <small>
                  <i className="fas fa-info-circle me-1"></i>
                  <strong>Note:</strong> These rates will be automatically applied when creating new bills. 
                  You can always override individual item rates during billing.
                </small>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GoldRatesPage;
