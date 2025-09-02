import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { getShopByUser, createShop } from '../services/shopService';

const ShopContext = createContext();

export const useShop = () => {
  const context = useContext(ShopContext);
  if (!context) {
    throw new Error('useShop must be used within a ShopProvider');
  }
  return context;
};

export const ShopProvider = ({ children }) => {
  const [shop, setShop] = useState(null);
  const [shopId, setShopId] = useState(null);
  const [loading, setLoading] = useState(true);
  const { currentUser } = useAuth();

  useEffect(() => {
    const loadShop = async () => {
      if (!currentUser) {
        console.log('No current user, clearing shop data');
        setShop(null);
        setShopId(null);
        setLoading(false);
        return;
      }

      try {
        console.log('Loading shop for user:', currentUser.uid);
        const userShop = await getShopByUser(currentUser.uid);
        if (userShop) {
          console.log('Shop found:', userShop);
          setShop(userShop);
          setShopId(userShop.id);
        } else {
          console.log('No shop found for user');
          setShop(null);
          setShopId(null);
        }
      } catch (error) {
        console.error('Error loading shop:', error);
        setShop(null);
        setShopId(null);
      } finally {
        setLoading(false);
      }
    };

    loadShop();
  }, [currentUser]);

  const createNewShop = async (shopData) => {
    try {
      console.log('Creating new shop with data:', shopData);
      const newShop = await createShop({
        ...shopData,
        ownerId: currentUser.uid
      });
      console.log('New shop created:', newShop);
      setShop(newShop);
      setShopId(newShop.id);
      return newShop;
    } catch (error) {
      console.error('Error creating shop:', error);
      throw error;
    }
  };

  const value = {
    shop,
    shopId,
    loading,
    createNewShop
  };

  return (
    <ShopContext.Provider value={value}>
      {children}
    </ShopContext.Provider>
  );
};
