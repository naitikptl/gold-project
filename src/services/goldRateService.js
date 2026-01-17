import apiRequest from './apiConfig';

// Default rates - shop owner can update these daily
const DEFAULT_RATES = {
  '24K': 6800,
  '22K': 6232,
  '18K': 5800,  // Fixed from 5100 to more realistic 5800
  '14K': 3978
};

/**
 * Save gold rates to backend (Admin function)
 */
export const saveGoldRatesToShop = async (shopId, rates, updatedBy) => {
  try {
    const dataToSave = {
      shopId,
      rates,
      updatedBy,
      rateDate: new Date().toISOString().split('T')[0] // YYYY-MM-DD format
    };

    const result = await apiRequest('/api/gold-rates?endpoint=save', {
      method: 'POST',
      body: JSON.stringify(dataToSave)
    });
    
    console.log('Gold rates saved successfully:', result);
    return result;
  } catch (error) {
    console.error('Error saving gold rates:', error);
    throw error;
  }
};

/**
 * Get current gold rates for a shop
 */
export const getGoldRatesForShop = async (shopId, forceRefresh = false) => {
  try {
    console.log('goldRateService: Getting rates for shopId:', shopId, 'forceRefresh:', forceRefresh);
    
    if (!shopId) {
      console.log('goldRateService: No shop ID provided, using default rates');
      return {
        rates: DEFAULT_RATES,
        isDefault: true,
        lastUpdated: new Date().toISOString()
      };
    }

    const result = await apiRequest(`/api/gold-rates?endpoint=today&shopId=${shopId}`);
    console.log('goldRateService: Found existing rates:', result);
    
    if (result.is_default) {
      return {
        rates: DEFAULT_RATES,
        lastUpdated: new Date().toISOString(),
        updatedBy: 'System',
        dateString: new Date().toDateString(),
        isCustom: false,
        isDefault: true
      };
    }
    
    let rates = {
      '24K': result.rate_24k,
      '22K': result.rate_22k,
      '18K': result.rate_18k,
      '14K': result.rate_14k
    };
    
    // Fix common data entry errors
    if (rates['18K'] && rates['18K'] > 50000) {
      console.log('goldRateService: Fixing obviously wrong 18K rate:', rates['18K']);
      rates['18K'] = Math.floor(rates['18K'] / 10);
    }
    
    const finalResult = {
      rates: rates,
      lastUpdated: result.updated_at,
      updatedBy: result.updated_by_name,
      dateString: result.rate_date,
      isCustom: !result.is_default
    };
    
    console.log('goldRateService: Returning processed rates:', finalResult);
    return finalResult;
  } catch (error) {
    console.error('goldRateService: Error getting rates, using defaults:', error);
    return {
      rates: DEFAULT_RATES,
      isDefault: true,
      lastUpdated: new Date().toISOString()
    };
  }
};

/**
 * Check if rates were updated today
 */
export const ratesUpdatedToday = (lastUpdated) => {
  if (!lastUpdated) return false;
  
  const lastUpdateDate = new Date(lastUpdated).toDateString();
  const today = new Date().toDateString();
  
  return lastUpdateDate === today;
};

/**
 * Update individual gold rate
 */
export const updateGoldRate = async (shopId, purity, newRate, updatedBy) => {
  try {
    const currentRates = await getGoldRatesForShop(shopId);
    const updatedRates = {
      ...currentRates.rates,
      [purity]: parseFloat(newRate)
    };
    
    return await saveGoldRatesToShop(shopId, updatedRates, updatedBy);
  } catch (error) {
    console.error('Error updating gold rate:', error);
    throw error;
  }
};

/**
 * Get rate for specific purity
 */
export const getGoldRateByPurity = async (shopId, purity) => {
  try {
    const goldRates = await getGoldRatesForShop(shopId);
    return goldRates.rates[purity] || goldRates.rates['22K'] || DEFAULT_RATES['22K'];
  } catch (error) {
    console.error('Error getting gold rate by purity:', error);
    return DEFAULT_RATES[purity] || DEFAULT_RATES['22K'];
  }
};

/**
 * Get gold rate history for a shop (last 30 days)
 */
export const getGoldRateHistory = async (shopId) => {
  try {
    const result = await apiRequest(`/api/gold-rates?endpoint=history&shopId=${shopId}&limit=30`);
    return result.rates || [];
  } catch (error) {
    console.error('Error getting gold rate history:', error);
    return [];
  }
};

/**
 * Save gold rate to history
 */
export const saveToHistory = async (shopId, rates, updatedBy) => {
  try {
    const historyRef = collection(db, 'goldRateHistory');
    const historyData = {
      shopId,
      rates,
      updatedBy,
      updatedAt: Timestamp.now(),
      dateString: new Date().toDateString()
    };
    
    await setDoc(doc(historyRef), historyData);
  } catch (error) {
    console.error('Error saving to history:', error);
  }
};

export default {
  saveGoldRatesToShop,
  getGoldRatesForShop,
  getGoldRateByPurity,
  updateGoldRate,
  ratesUpdatedToday,
  getGoldRateHistory,
  saveToHistory
};
