import apiRequest from './apiConfig';

// Get today's gold rates for a shop (or latest available)
export const getGoldRatesForShop = async (shopId) => {
  try {
    if (!shopId) {
      console.error('No shop ID provided');
      return getDefaultRates();
    }

    const result = await apiRequest(`/api/gold-rates?endpoint=get&shopId=${shopId}`);
    return result;
  } catch (error) {
    console.error('Error fetching gold rates:', error);
    return getDefaultRates();
  }
};

// Update gold rates (owner only)
export const updateGoldRates = async (shopId, rates, rateDate = null) => {
  try {
    const result = await apiRequest('/api/gold-rates?endpoint=update', {
      method: 'POST',
      body: JSON.stringify({
        shopId,
        rate24k: rates.rate24k,
        rate22k: rates.rate22k,
        rate18k: rates.rate18k,
        rate14k: rates.rate14k,
        rateDate: rateDate || new Date().toISOString().split('T')[0]
      })
    });
    return result;
  } catch (error) {
    console.error('Error updating gold rates:', error);
    throw error;
  }
};

// Get gold rate history
export const getGoldRateHistory = async (shopId, limit = 30) => {
  try {
    const result = await apiRequest(`/api/gold-rates?endpoint=history&shopId=${shopId}&limit=${limit}`);
    return result;
  } catch (error) {
    console.error('Error fetching gold rate history:', error);
    throw error;
  }
};

// Get all gold rate changes (detailed history with previous values)
export const getGoldRateChanges = async (shopId, limit = 50) => {
  try {
    const result = await apiRequest(`/api/gold-rates?endpoint=changes&shopId=${shopId}&limit=${limit}`);
    return result;
  } catch (error) {
    console.error('Error fetching gold rate changes:', error);
    throw error;
  }
};

// Get default rates (fallback)
const getDefaultRates = () => {
  return {
    rates: {
      '24K': 6500,
      '22K': 6000,
      '18K': 4900,
      '14K': 3800
    },
    date: new Date().toISOString().split('T')[0],
    isDefault: true
  };
};

export default {
  getGoldRatesForShop,
  updateGoldRates,
  getGoldRateHistory,
  getGoldRateChanges
};
