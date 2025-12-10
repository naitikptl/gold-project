import React, { useState } from 'react';
import { useGoldRates } from '../hooks/useGoldRates';
import { useAuth } from '../contexts/AuthContext';
import { useShop } from '../contexts/ShopContext';

const AdminGoldRates = () => {
  const { currentUser } = useAuth();
  const { shop } = useShop();
  const { goldRates, rateInfo, loading, error, updateRates } = useGoldRates();
  
  const [editMode, setEditMode] = useState(false);
  const [tempRates, setTempRates] = useState(goldRates);
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  React.useEffect(() => {
    setTempRates(goldRates);
  }, [goldRates]);

  const handleRateChange = (purity, value) => {
    setTempRates(prev => ({
      ...prev,
      [purity]: parseFloat(value) || 0
    }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setSuccessMessage('');
      
      // Validate rates
      const purities = ['24K', '22K', '18K', '14K'];
      for (const purity of purities) {
        if (!tempRates[purity] || tempRates[purity] < 1000 || tempRates[purity] > 15000) {
          throw new Error(`${purity} rate should be between ₹1,000 and ₹15,000 per gram`);
        }
      }
      
      await updateRates(tempRates);
      setEditMode(false);
      setSuccessMessage('Gold rates updated successfully! ✅');
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccessMessage(''), 3000);
      
    } catch (err) {
      console.error('Error saving rates:', err);
      alert(`Error: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setTempRates(goldRates);
    setEditMode(false);
  };

  const getTodayDate = () => {
    return new Date().toLocaleDateString('en-IN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="card">
        <div className="card-body text-center">
          <div className="spinner-border text-warning" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-2">Loading gold rates...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card shadow-sm">
      <div className="card-header d-flex justify-content-between align-items-center">
        <h5 className="mb-0">
          <i className="fas fa-coins text-warning me-2"></i>
          Daily Gold Rate Management
        </h5>
        {!editMode && (
          <button 
            className="btn btn-primary btn-sm"
            onClick={() => setEditMode(true)}
          >
            <i className="fas fa-edit me-1"></i>
            Update Rates
          </button>
        )}
      </div>
      
      <div className="card-body">
        {/* Today's Date */}
        <div className="alert alert-info d-flex align-items-center mb-3">
          <i className="fas fa-calendar-day me-2"></i>
          <strong>Today: {getTodayDate()}</strong>
          {rateInfo.updatedToday && (
            <span className="badge bg-success ms-auto">
              <i className="fas fa-check me-1"></i>
              Updated Today
            </span>
          )}
        </div>

        {/* Success Message */}
        {successMessage && (
          <div className="alert alert-success" role="alert">
            {successMessage}
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="alert alert-danger" role="alert">
            <i className="fas fa-exclamation-triangle me-1"></i>
            {error}
          </div>
        )}

        {/* Gold Rates Grid */}
        <div className="row">
          {Object.entries(editMode ? tempRates : goldRates).map(([purity, rate]) => (
            <div key={purity} className="col-md-6 col-lg-3 mb-3">
              <div className="card border">
                <div className="card-body text-center">
                  <h6 className="card-title text-warning mb-1">
                    <i className="fas fa-gem me-1"></i>
                    {purity} Gold
                  </h6>
                  
                  {editMode ? (
                    <div className="input-group">
                      <span className="input-group-text">₹</span>
                      <input
                        type="number"
                        className="form-control text-center fw-bold"
                        value={rate}
                        onChange={(e) => handleRateChange(purity, e.target.value)}
                        min="1000"
                        max="15000"
                        step="10"
                      />
                      <span className="input-group-text">/g</span>
                    </div>
                  ) : (
                    <div className="h4 text-success mb-0">
                      ₹{rate?.toLocaleString()}/g
                    </div>
                  )}
                  
                  <small className="text-muted">
                    {purity === '24K' && '99.9% Pure'}
                    {purity === '22K' && '91.6% Pure'}
                    {purity === '18K' && '75% Pure'}
                    {purity === '14K' && '58.5% Pure'}
                  </small>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Edit Mode Actions */}
        {editMode && (
          <div className="d-flex justify-content-end gap-2 mt-3">
            <button 
              className="btn btn-secondary"
              onClick={handleCancel}
              disabled={saving}
            >
              <i className="fas fa-times me-1"></i>
              Cancel
            </button>
            <button 
              className="btn btn-success"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2"></span>
                  Saving...
                </>
              ) : (
                <>
                  <i className="fas fa-save me-1"></i>
                  Save Rates
                </>
              )}
            </button>
          </div>
        )}

        {/* Rate Info */}
        {rateInfo.lastUpdated && (
          <div className="mt-3 pt-3 border-top">
            <small className="text-muted">
              <i className="fas fa-info-circle me-1"></i>
              <strong>Last Updated:</strong> {new Date(rateInfo.lastUpdated).toLocaleString()}<br/>
              <strong>Updated by:</strong> {rateInfo.updatedBy}<br/>
              {!rateInfo.updatedToday && (
                <span className="text-warning">
                  <i className="fas fa-exclamation-triangle me-1"></i>
                  <strong>Reminder:</strong> Consider updating today's rates
                </span>
              )}
            </small>
          </div>
        )}

        {/* Quick Tips */}
        <div className="mt-3 p-3 bg-light rounded">
          <h6 className="text-primary mb-2">
            <i className="fas fa-lightbulb me-1"></i>
            Daily Rate Management Tips
          </h6>
          <ul className="mb-0 small text-muted">
            <li>Update rates every morning before opening</li>
            <li>Check local market rates and international gold prices</li>
            <li>Consider making charges and local taxes in your pricing</li>
            <li>Keep rates competitive with other local shops</li>
            <li>Save a copy of today's rates for your records</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default AdminGoldRates;
