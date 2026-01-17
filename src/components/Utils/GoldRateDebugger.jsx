import React from 'react';
import { useGoldRates } from '../../hooks/useGoldRates';
import { useShop } from '../../contexts/ShopContext';

const GoldRateDebugger = () => {
  const { shopId } = useShop();
  const { goldRates, rateInfo, loading, error, refreshRates } = useGoldRates();

  return (
    <div className="card mt-3">
      <div className="card-header d-flex justify-content-between align-items-center">
        <h5>Gold Rate Debugger</h5>
        <button 
          className="btn btn-sm btn-outline-primary"
          onClick={refreshRates}
          disabled={loading}
        >
          {loading ? 'Loading...' : 'Refresh Rates'}
        </button>
      </div>
      <div className="card-body">
        <div><strong>Shop ID:</strong> {shopId || 'Not Available'}</div>
        <div><strong>Loading:</strong> {loading ? 'Yes' : 'No'}</div>
        <div><strong>Error:</strong> {error || 'None'}</div>
        
        <hr />
        
        <h6>Current Rates:</h6>
        <pre>{JSON.stringify(goldRates, null, 2)}</pre>
        
        <h6>Rate Info:</h6>
        <pre>{JSON.stringify(rateInfo, null, 2)}</pre>
      </div>
    </div>
  );
};

export default GoldRateDebugger;