import React from 'react';
import { useGoldRates } from '../hooks/useGoldRates';

const GoldRatesDisplay = ({ compact = false, showUpdateButton = false }) => {
  const { goldRates, rateInfo, loading } = useGoldRates();

  if (loading) {
    return (
      <div className="text-center py-2">
        <div className="spinner-border spinner-border-sm text-warning" role="status">
          <span className="visually-hidden">Loading rates...</span>
        </div>
      </div>
    );
  }

  if (compact) {
    return (
      <div className="gold-rates-compact">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <small className="text-muted fw-bold">
            <i className="fas fa-coins text-warning me-1"></i>
            Today's Gold Rates
          </small>
          {rateInfo.updatedToday && (
            <span className="badge bg-success badge-sm">
              Updated
            </span>
          )}
        </div>
        
        <div className="row g-1">
          {Object.entries(goldRates).map(([purity, rate]) => (
            <div key={purity} className="col-6">
              <div className="text-center p-1 border rounded">
                <small className="text-warning fw-bold">{purity}</small><br/>
                <small className="fw-bold">₹{rate?.toLocaleString()}</small>
              </div>
            </div>
          ))}
        </div>
        
        {!rateInfo.updatedToday && (
          <small className="text-warning mt-1 d-block">
            <i className="fas fa-exclamation-triangle me-1"></i>
            Rates not updated today
          </small>
        )}
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header d-flex justify-content-between align-items-center">
        <h6 className="mb-0">
          <i className="fas fa-coins text-warning me-2"></i>
          Current Gold Rates
        </h6>
        {rateInfo.updatedToday ? (
          <span className="badge bg-success">
            <i className="fas fa-check me-1"></i>
            Updated Today
          </span>
        ) : (
          <span className="badge bg-warning text-dark">
            <i className="fas fa-clock me-1"></i>
            Needs Update
          </span>
        )}
      </div>
      
      <div className="card-body">
        <div className="row text-center">
          {Object.entries(goldRates).map(([purity, rate]) => (
            <div key={purity} className="col-6 mb-3">
              <div className="border rounded p-2">
                <h6 className="text-warning mb-1">{purity} Gold</h6>
                <strong>₹{rate?.toLocaleString()}/g</strong>
              </div>
            </div>
          ))}
        </div>
        
        <div className="text-center">
          <small className="text-muted">
            <i className="fas fa-info-circle me-1"></i>
            {rateInfo.lastUpdated && (
              <>
                Last updated: {new Date(rateInfo.lastUpdated).toLocaleDateString()}<br/>
                By: {rateInfo.updatedBy}
              </>
            )}
          </small>
        </div>
      </div>
    </div>
  );
};

export default GoldRatesDisplay;
