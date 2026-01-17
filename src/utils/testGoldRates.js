import { getGoldRatesForShop } from '../services/goldRateService';

/**
 * Manual test function for gold rates
 * Call this from browser console: window.testGoldRates('your-shop-id')
 */
window.testGoldRates = async (shopId) => {
  try {
    console.log('Testing gold rates for shopId:', shopId);
    const rates = await getGoldRatesForShop(shopId);
    console.log('Fetched rates:', rates);
    return rates;
  } catch (error) {
    console.error('Error testing gold rates:', error);
    return error;
  }
};

console.log('Gold rates test function loaded. Use: window.testGoldRates("your-shop-id")');