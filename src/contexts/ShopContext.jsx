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
  const [userRole, setUserRole] = useState(null); // 'owner' or 'employee'
  const [permissions, setPermissions] = useState([]);
  const { currentUser } = useAuth();

  useEffect(() => {
    const loadShop = async () => {
      if (!currentUser) {
        console.log('No current user, clearing shop data');
        setShop(null);
        setShopId(null);
        setUserRole(null);
        setPermissions([]);
        setLoading(false);
        return;
      }

      try {
        console.log('Loading shop for user:', currentUser.uid);
        const userShop = await getShopByUser(currentUser.uid);
        if (userShop) {
          console.log('Shop found:', userShop);
          console.log('Shop userPermissions:', userShop.userPermissions);
          setShop(userShop);
          setShopId(userShop.id);
          
          // Determine user role
          if (userShop.ownerId === currentUser.uid) {
            console.log('User is shop owner');
            setUserRole('owner');
            setPermissions(['all']); // Owners have all permissions
          } else if (userShop.employees && userShop.employees.includes(currentUser.uid)) {
            console.log('User is employee');
            console.log('Employee permissions from userShop.userPermissions:', userShop.userPermissions);
            setUserRole('employee');
            // Get employee permissions from the shop data
            const employeePermissions = userShop.userPermissions || [];
            console.log('Setting permissions to:', employeePermissions);
            setPermissions(employeePermissions);
          }
        } else {
          console.log('No shop found for user');
          setShop(null);
          setShopId(null);
          setUserRole(null);
          setPermissions([]);
        }
      } catch (error) {
        console.error('Error loading shop:', error);
        setShop(null);
        setShopId(null);
        setUserRole(null);
        setPermissions([]);
      } finally {
        setLoading(false);
      }
    };

    loadShop();
  }, [currentUser]);

  // Listen for shop changes when employee joins
  useEffect(() => {
    if (currentUser) {
      const checkShopStatus = async () => {
        try {
          const userShop = await getShopByUser(currentUser.uid);
          if (userShop && !shop) {
            // User just joined a shop, update state
            setShop(userShop);
            setShopId(userShop.id);
            
            if (userShop.ownerId === currentUser.uid) {
              setUserRole('owner');
              setPermissions(['all']);
            } else if (userShop.employees && userShop.employees.includes(currentUser.uid)) {
              setUserRole('employee');
              const employeePermissions = userShop.userPermissions || [];
              setPermissions(employeePermissions);
            }
          }
        } catch (error) {
          console.error('Error checking shop status:', error);
        }
      };

      // Check shop status every few seconds when user doesn't have a shop
      const interval = !shop ? setInterval(checkShopStatus, 3000) : null;
      
      return () => {
        if (interval) clearInterval(interval);
      };
    }
  }, [currentUser, shop]);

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

  const refreshShopData = async () => {
    if (currentUser) {
      setLoading(true);
      try {
        console.log('Refreshing shop data for user:', currentUser.uid);
        const userShop = await getShopByUser(currentUser.uid);
        if (userShop) {
          console.log('Shop refreshed:', userShop);
          console.log('Shop userPermissions:', userShop.userPermissions);
          setShop(userShop);
          setShopId(userShop.id);
          
          // Determine user role
          if (userShop.ownerId === currentUser.uid) {
            console.log('User is shop owner');
            setUserRole('owner');
            setPermissions(['all']); // Owners have all permissions
          } else if (userShop.employees && userShop.employees.includes(currentUser.uid)) {
            console.log('User is employee');
            console.log('Employee permissions from userShop.userPermissions:', userShop.userPermissions);
            setUserRole('employee');
            // Get employee permissions from the shop data
            const employeePermissions = userShop.userPermissions || [];
            console.log('Setting permissions to:', employeePermissions);
            setPermissions(employeePermissions);
          }
        }
      } catch (error) {
        console.error('Error refreshing shop data:', error);
      } finally {
        setLoading(false);
      }
    }
  };

  const value = {
    shop,
    shopId,
    loading,
    userRole,
    permissions,
    createNewShop,
    refreshShopData
  };

  return (
    <ShopContext.Provider value={value}>
      {children}
    </ShopContext.Provider>
  );
};
