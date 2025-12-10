import { useState, useEffect } from 'react';
import { getGoldRatesForShop, saveGoldRatesToFirebase, ratesUpdatedToday } from '../services/goldRateService';
import { useShop } from '../contexts/ShopContext';
import { useAuth } from '../contexts/AuthContext';

/**
 * Custom hook for managing shop gold rates
 */
export const useGoldRates = () => {
  const { shopId } = useShop();
  const { currentUser } = useAuth();
  
  const [goldRates, setGoldRates] = useState({
    '24K': 6800,
    '22K': 6232,
    '18K': 5100,
    '14K': 3978
  });
  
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
    if (shopId) {
      fetchRates();
    }
  }, [shopId]);

  const fetchRates = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const ratesData = await getGoldRatesForShop(shopId);
      
      setGoldRates(ratesData.rates);
      setRateInfo({
        lastUpdated: ratesData.lastUpdated,
        updatedBy: ratesData.updatedBy,
        isCustom: ratesData.isCustom,
        updatedToday: ratesUpdatedToday(ratesData.lastUpdated),
        dateString: ratesData.dateString
      });
      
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
      
      const savedRates = await saveGoldRatesToFirebase(
        shopId, 
        newRates, 
        currentUser.email || currentUser.uid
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

  return {
    goldRates,
    rateInfo,
    loading,
    error,
    fetchRates,
    updateRates,
    getRateByPurity
  };
};

export default useGoldRates;
