import { useState, useEffect } from 'react';
import { getGoldRatesForShop, saveGoldRatesToShop, ratesUpdatedToday } from '../services/goldRateService';
import { useShop } from '../contexts/ShopContext';
import { useAuth } from '../contexts/AuthContext';

/**
 * Custom hook for managing shop gold rates
 */
export const useGoldRates = (customShopId = null) => {
  const { shopId: contextShopId } = useShop();
  const { currentUser } = useAuth();
  
  // Use custom shopId if provided, otherwise fall back to context
  const shopId = customShopId || contextShopId;
  
  const [goldRates, setGoldRates] = useState(null);
  
  const [rateInfo, setRateInfo] = useState({
    lastUpdated: null,
    updatedBy: null,
    isCustom: false,
    updatedToday: false
  });
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch rates when shopId changes
  useEffect(() => {
    console.log('useGoldRates: shopId changed:', shopId);
    if (shopId) {
      console.log('useGoldRates: Fetching rates for shopId:', shopId);
      fetchRates();
    } else {
      console.log('useGoldRates: No shopId provided, using defaults');
      // Set default rates when no shopId
      setGoldRates({
        '24K': 6800,
        '22K': 6232,
        '18K': 5100,
        '14K': 3978
      });
      setLoading(false);
    }
  }, [shopId]);

  const fetchRates = async () => {
    try {
      console.log('useGoldRates: Starting fetchRates for shopId:', shopId);
      setLoading(true);
      setError(null);
      
      // Force fresh fetch with cache bypass
      const ratesData = await getGoldRatesForShop(shopId, true);
      console.log('useGoldRates: Received rates data:', ratesData);
      
      if (ratesData && ratesData.rates) {
        setGoldRates(ratesData.rates);
        console.log('useGoldRates: Updated goldRates state:', ratesData.rates);
        setRateInfo({
          lastUpdated: ratesData.lastUpdated,
          updatedBy: ratesData.updatedBy,
          isCustom: ratesData.isCustom,
          updatedToday: ratesUpdatedToday(ratesData.lastUpdated),
          dateString: ratesData.dateString
        });
      }
    } catch (err) {
      console.error('Error fetching gold rates:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const updateRates = async (newRates) => {
    try {
      setLoading(true);
      setError(null);
      
      const savedRates = await saveGoldRatesToShop(
        shopId, 
        newRates, 
        currentUser.email || currentUser.id
      );
      
      setGoldRates(savedRates.rates);
      setRateInfo({
        lastUpdated: savedRates.lastUpdated,
        updatedBy: savedRates.updatedBy,
        isCustom: true,
        updatedToday: true,
        dateString: savedRates.dateString
      });
      
      return savedRates;
      
    } catch (err) {
      console.error('Error updating gold rates:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const getRateByPurity = (purity) => {
    return goldRates[purity] || goldRates['22K'];
  };

  const refreshRates = async () => {
    if (shopId) {
      console.log('useGoldRates: Force refreshing rates for shopId:', shopId);
      await fetchRates();
    }
  };

  return {
    goldRates,
    rateInfo,
    loading,
    error,
    fetchRates,
    refreshRates,
    updateRates,
    getRateByPurity
  };
};

export default useGoldRates;
