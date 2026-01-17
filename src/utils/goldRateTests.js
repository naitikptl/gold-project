import { getGoldRatesForShop, saveGoldRatesToShop } from '../services/goldRateService';

/**
 * Test function to save sample gold rates
 * Call from browser console: window.saveTestRates('your-shop-id')
 */
window.saveTestRates = async (shopId) => {
  try {
    console.log('Saving test rates for shopId:', shopId);
    const testRates = {
      '24K': 7200,
      '22K': 6600,
      '18K': 5400,
      '14K': 4200
    };
    const result = await saveGoldRatesToShop(shopId, testRates, 'TestUser');
    console.log('Test rates saved:', result);
    return result;
  } catch (error) {
    console.error('Error saving test rates:', error);
    return error;
  }
};

/**
 * Test function to fetch gold rates
 * Call from browser console: window.fetchTestRates('your-shop-id')
 */
window.fetchTestRates = async (shopId) => {
  try {
    console.log('Fetching test rates for shopId:', shopId);
    const result = await getGoldRatesForShop(shopId);
    console.log('Test rates fetched:', result);
    return result;
  } catch (error) {
    console.error('Error fetching test rates:', error);
    return error;
  }
};

console.log('Gold rates test functions loaded:');
console.log('- window.saveTestRates("your-shop-id")');
console.log('- window.fetchTestRates("your-shop-id")');