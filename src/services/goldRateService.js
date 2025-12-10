import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc,
  Timestamp,
  query,
  orderBy,
  limit,
  getDocs
} from 'firebase/firestore';
import { db } from '../config/firebase';

// Default rates - shop owner can update these daily
const DEFAULT_RATES = {
  '24K': 6800,
  '22K': 6232,
  '18K': 5100,
  '14K': 3978
};

/**
 * Save gold rates to Firebase (Admin function)
 */
export const saveGoldRatesToFirebase = async (shopId, rates, updatedBy) => {
  try {
    const goldRatesRef = doc(db, 'goldRates', shopId);
    
    const dataToSave = {
      rates,
      shopId,
      updatedBy,
      updatedAt: Timestamp.now(),
      dateString: new Date().toDateString(),
      lastUpdated: new Date().toISOString()
    };

    await setDoc(goldRatesRef, dataToSave, { merge: true });
    console.log('Gold rates saved successfully:', dataToSave);
    
    return dataToSave;
  } catch (error) {
    console.error('Error saving gold rates:', error);
    throw error;
  }
};

/**
 * Get current gold rates for a shop
 */
export const getGoldRatesForShop = async (shopId) => {
  try {
    const goldRatesRef = doc(db, 'goldRates', shopId);
    const goldRatesSnap = await getDoc(goldRatesRef);
    
    if (goldRatesSnap.exists()) {
      const data = goldRatesSnap.data();
      return {
        rates: data.rates || DEFAULT_RATES,
        lastUpdated: data.lastUpdated,
        updatedBy: data.updatedBy,
        updatedAt: data.updatedAt,
        dateString: data.dateString,
        isCustom: true
      };
    } else {
      // No custom rates found, return defaults
      return {
        rates: DEFAULT_RATES,
        lastUpdated: new Date().toISOString(),
        updatedBy: 'System',
        dateString: new Date().toDateString(),
        isCustom: false,
        isDefault: true
      };
    }
  } catch (error) {
    console.error('Error getting gold rates:', error);
    return {
      rates: DEFAULT_RATES,
      lastUpdated: new Date().toISOString(),
      updatedBy: 'System',
      error: error.message,
      isDefault: true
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
    
    return await saveGoldRatesToFirebase(shopId, updatedRates, updatedBy);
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
    const historyRef = collection(db, 'goldRateHistory');
    const q = query(
      historyRef,
      orderBy('updatedAt', 'desc'),
      limit(30)
    );
    
    const querySnapshot = await getDocs(q);
    const history = [];
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      if (data.shopId === shopId) {
        history.push({
          id: doc.id,
          ...data
        });
      }
    });
    
    return history;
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
  saveGoldRatesToFirebase,
  getGoldRatesForShop,
  getGoldRateByPurity,
  updateGoldRate,
  ratesUpdatedToday,
  getGoldRateHistory,
  saveToHistory
};
