import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useShop } from '../../contexts/ShopContext';
import { useAdmin } from '../../contexts/AdminContext';
import { getGoldRatesForShop, updateGoldRates, getGoldRateChanges } from '../../services/goldRateService';

const AdminGoldRates = () => {
  const { currentUser } = useAuth();
  const { shop, shopId } = useShop();
  const { shopOwnerData } = useAdmin();
  
  // Use shopId consistently for both admin and employee
  const effectiveShopId = shopId || shopOwnerData?.id;
  
  const [goldRates, setGoldRates] = useState({
    '24K': 6500,
    '22K': 6000,
    '18K': 4900,
    '14K': 3800
  });
  
  const [rateInfo, setRateInfo] = useState({
    date: null,
    updatedBy: null,
    isOld: false,
    isDefault: false
  });
  
  const [editMode, setEditMode] = useState(false);
  const [tempRates, setTempRates] = useState(goldRates);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState([]);

  // Fetch rates on component mount
  useEffect(() => {
    if (effectiveShopId) {
      fetchRates();
    }
  }, [effectiveShopId]);

  // Update temp rates when gold rates change
  useEffect(() => {
    setTempRates(goldRates);
  }, [goldRates]);

  const fetchRates = async () => {
    try {
      setLoading(true);
      setError('');
      
      const ratesData = await getGoldRatesForShop(effectiveShopId);
      
      setGoldRates(ratesData.rates);
      setRateInfo({
        date: ratesData.date,
        updatedBy: ratesData.updatedBy,
        isOld: ratesData.isOld || false,
        isDefault: ratesData.isDefault || false
      });
      
    } catch (err) {
      console.error('Error fetching gold rates:', err);
      setError('Failed to load gold rates: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    try {
      const historyData = await getGoldRateChanges(effectiveShopId, 50);
      setHistory(historyData);
    } catch (err) {
      console.error('Error fetching history:', err);
    }
  };

  const handleRateChange = (purity, value) => {
    // Allow empty string or valid number
    const numValue = value === '' ? '' : parseFloat(value) || '';
    setTempRates(prev => ({
      ...prev,
      [purity]: numValue
    }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setSuccessMessage('');
      setError('');
      
      if (!effectiveShopId) {
        throw new Error('Shop ID not found. Please ensure you are properly logged in as shop owner.');
      }
      
      // Validate rates
      const purities = ['24K', '22K', '18K', '14K'];
      for (const purity of purities) {
        if (!tempRates[purity] || tempRates[purity] < 1000 || tempRates[purity] > 150000) {
          throw new Error(`${purity} rate should be between ₹1,000 and ₹1,50,000 per gram`);
        }
      }
      
      // Use today's date for rate update
      const rateDate = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
      
      // Update rates in database
      await updateGoldRates(effectiveShopId, {
        rate24k: tempRates['24K'],
        rate22k: tempRates['22K'],
        rate18k: tempRates['18K'],
        rate14k: tempRates['14K']
      }, rateDate);
      
      // Refresh rates from database
      await fetchRates();
      
      setEditMode(false);
      setSuccessMessage('Gold rates updated successfully!');
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccessMessage(''), 3000);
      
    } catch (err) {
      console.error('Error saving gold rates:', err);
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setTempRates(goldRates);
    setEditMode(false);
    setError('');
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

  if (!effectiveShopId) {
    return (
      <div className="card">
        <div className="card-body text-center">
          <div className="alert alert-warning">
            <i className="fas fa-exclamation-triangle me-2"></i>
            Shop information not found. Please ensure you are properly logged in as a shop owner.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header d-flex justify-content-between align-items-center">
        <h5 className="mb-0">
          <i className="fas fa-coins me-2"></i>
          Gold Rates Management
        </h5>
        <div>
          {!editMode && (
            <>
              <button 
                className="btn btn-outline-secondary me-2"
                onClick={() => setShowHistory(!showHistory)}
              >
                <i className="fas fa-history me-1"></i>
                {showHistory ? 'Hide History' : 'View History'}
              </button>
              <button 
                className="btn btn-primary"
                onClick={() => setEditMode(true)}
              >
                <i className="fas fa-edit me-1"></i>
                Update Rates
              </button>
            </>
          )}
        </div>
      </div>
      <div className="card-body">
        {/* Success Message */}
        {successMessage && (
          <div className="alert alert-success alert-dismissible fade show">
            <i className="fas fa-check-circle me-2"></i>
            {successMessage}
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="alert alert-danger">
            <i className="fas fa-exclamation-circle me-2"></i>
            {error}
          </div>
        )}

        {/* Daily Rate Management */}
        <div className="d-flex align-items-center p-3 bg-light rounded mb-4">
          <i className="fas fa-calendar-day text-primary me-3 fs-4"></i>
          <div>
            <h6 className="mb-1">
              <i className="fas fa-clock me-1"></i>
              Today: {new Date().toLocaleDateString('en-IN', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </h6>
            {!rateInfo.isOld && !rateInfo.isDefault && (
              <span className="badge bg-success">
                <i className="fas fa-check me-1"></i>
                Updated Today
              </span>
            )}
            {rateInfo.isOld && (
              <span className="badge bg-warning">
                <i className="fas fa-exclamation-triangle me-1"></i>
                Using Previous Rate - Please Update
              </span>
            )}
            {rateInfo.isDefault && (
              <span className="badge bg-secondary">
                <i className="fas fa-info-circle me-1"></i>
                Default Rate - Please Set Today's Rate
              </span>
            )}
          </div>
        </div>

        {/* Gold Rates Grid */}
        <div className="row g-4 mb-4">
          {[
            { purity: '14K', percentage: '58.5%', color: 'warning' },
            { purity: '24K', percentage: '99.9%', color: 'success' },
            { purity: '22K', percentage: '91.6%', color: 'info' },
            { purity: '18K', percentage: '75%', color: 'primary' }
          ].map(({ purity, percentage, color }) => (
            <div key={purity} className="col-md-6 col-lg-3">
              <div className={`card border-${color} h-100`}>
                <div className={`card-header bg-${color} text-white text-center py-2`}>
                  <i className="fas fa-gem me-2"></i>
                  <strong>{purity} Gold</strong>
                </div>
                <div className="card-body text-center">
                  <div className="mb-2">
                    {editMode ? (
                      <div className="input-group">
                        <span className="input-group-text">₹</span>
                        <input
                          type="number"
                          className="form-control"
                          value={tempRates[purity] === '' ? '' : tempRates[purity]}
                          onChange={(e) => handleRateChange(purity, e.target.value)}
                          min="1000"
                          max="150000"
                          step="10"
                          placeholder="Enter rate"
                        />
                        <span className="input-group-text">/g</span>
                      </div>
                    ) : (
                      <h4 className={`text-${color} mb-0`}>
                        ₹{goldRates[purity]?.toLocaleString()}/g
                      </h4>
                    )}
                  </div>
                  <small className="text-muted">{percentage} Pure</small>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Action Buttons */}
        {editMode && (
          <div className="d-flex gap-2 justify-content-center">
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
            <button 
              className="btn btn-secondary"
              onClick={handleCancel}
              disabled={saving}
            >
              <i className="fas fa-times me-1"></i>
              Cancel
            </button>
          </div>
        )}

        {/* Rate Information */}
        {rateInfo.date && (
          <div className="mt-4 p-3 bg-light rounded">
            <div className="row text-center">
              <div className="col-md-4">
                <i className="fas fa-calendar text-muted me-1"></i>
                <strong>Rate Date:</strong><br />
                <span className="text-muted">
                  {new Date(rateInfo.date).toLocaleDateString('en-IN')}
                </span>
              </div>
              <div className="col-md-4">
                <i className="fas fa-info-circle text-muted me-1"></i>
                <strong>Status:</strong><br />
                <span className={`badge ${rateInfo.isOld ? 'bg-warning' : rateInfo.isDefault ? 'bg-secondary' : 'bg-success'}`}>
                  {rateInfo.isOld ? 'Using Previous Rate' : rateInfo.isDefault ? 'Default Rate' : 'Current Rate'}
                </span>
              </div>
              <div className="col-md-4">
                <i className="fas fa-user text-muted me-1"></i>
                <strong>Updated by:</strong><br />
                <span className="text-muted">{rateInfo.updatedBy || 'System'}</span>
              </div>
            </div>
          </div>
        )}

        {/* History Section */}
        {showHistory && (
          <div className="mt-4">
            <h6 className="text-primary mb-3">
              <i className="fas fa-history me-2"></i>
              All Rate Changes History
            </h6>
            {history.length > 0 ? (
              <div className="table-responsive">
                <table className="table table-striped table-hover">
                  <thead className="table-light">
                    <tr>
                      <th>Date & Time</th>
                      <th>Change Type</th>
                      <th>24K</th>
                      <th>22K</th>
                      <th>18K</th>
                      <th>14K</th>
                      <th>Updated By</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((change, index) => (
                      <tr key={index}>
                        <td>
                          <div className="small">
                            <div>{new Date(change.changedAt).toLocaleDateString('en-IN')}</div>
                            <div className="text-muted">{new Date(change.changedAt).toLocaleTimeString('en-IN')}</div>
                          </div>
                        </td>
                        <td>
                          <span className={`badge ${change.changeType === 'created' ? 'bg-success' : 'bg-info'}`}>
                            {change.changeType === 'created' ? 'Created' : 'Updated'}
                          </span>
                        </td>
                        <td>
                          <div>₹{change.rates['24K'].toLocaleString('en-IN')}</div>
                          {change.previousRates && (
                            <div className="small text-muted">
                              (was ₹{change.previousRates['24K'].toLocaleString('en-IN')})
                            </div>
                          )}
                        </td>
                        <td>
                          <div>₹{change.rates['22K'].toLocaleString('en-IN')}</div>
                          {change.previousRates && (
                            <div className="small text-muted">
                              (was ₹{change.previousRates['22K'].toLocaleString('en-IN')})
                            </div>
                          )}
                        </td>
                        <td>
                          <div>₹{change.rates['18K'].toLocaleString('en-IN')}</div>
                          {change.previousRates && (
                            <div className="small text-muted">
                              (was ₹{change.previousRates['18K'].toLocaleString('en-IN')})
                            </div>
                          )}
                        </td>
                        <td>
                          <div>₹{change.rates['14K'].toLocaleString('en-IN')}</div>
                          {change.previousRates && (
                            <div className="small text-muted">
                              (was ₹{change.previousRates['14K'].toLocaleString('en-IN')})
                            </div>
                          )}
                        </td>
                        <td>{change.updatedBy || 'Unknown'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="alert alert-info">
                <i className="fas fa-info-circle me-2"></i>
                No rate history available yet. Changes will appear here after you update rates.
              </div>
            )}
          </div>
        )}

        {/* Rate Information */}
        {rateInfo.lastUpdated && (
          <div className="mt-4 p-3 bg-light rounded">
            <div className="row text-center">
              <div className="col-md-6">
                <i className="fas fa-clock text-muted me-1"></i>
                <strong>Last Updated:</strong><br />
                <span className="text-muted">
                  {new Date(rateInfo.lastUpdated).toLocaleString()}
                </span>
              </div>
              <div className="col-md-6">
                <i className="fas fa-user text-muted me-1"></i>
                <strong>Updated by:</strong><br />
                <span className="text-muted">{rateInfo.updatedBy}</span>
              </div>
            </div>
          </div>
        )}

        {/* Tips */}
        <div className="mt-4">
          <h6 className="text-primary">
            <i className="fas fa-lightbulb me-2"></i>
            Daily Rate Management Tips
          </h6>
          <ul className="text-muted small mb-0">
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
