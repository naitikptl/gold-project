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
  const [permissions, setPermissions] = useState({});
  const { currentUser } = useAuth();

  useEffect(() => {
    const loadShop = async () => {
      if (!currentUser) {
        console.log('No current user, clearing shop data');
        setShop(null);
        setShopId(null);
        setUserRole(null);
        setPermissions({});
        setLoading(false);
        return;
      }

      try {
        console.log('Loading shop for user:', currentUser.id || currentUser.uid);
        const userShop = await getShopByUser();
        console.log('getShopByUser returned:', userShop);
        
        // Check if userShop is null, undefined, or an empty object
        if (userShop && userShop.id) {
          console.log('Shop found with ID:', userShop.id);
          setShop(userShop);
          setShopId(userShop.id);
          
          // Determine user role from the response
          if (userShop.role === 'owner' || userShop.owner_id === currentUser.id) {
            console.log('User is shop owner');
            setUserRole('owner');
            setPermissions({ all: true }); // Owners have all permissions
          } else {
            console.log('User is employee with role:', userShop.role);
            console.log('Employee permissions:', userShop.permissions);
            setUserRole('employee');
            // Parse permissions if it's an array and convert to object
            let perms = userShop.permissions || {};
            if (Array.isArray(perms)) {
              // Convert array to object: ['create_bills', 'view_customers'] -> {create_bills: true, view_customers: true}
              const permsObj = {};
              perms.forEach(p => { permsObj[p] = true; });
              perms = permsObj;
            } else if (typeof perms === 'string') {
              // If it's a JSON string, parse it
              try {
                perms = JSON.parse(perms);
                if (Array.isArray(perms)) {
                  const permsObj = {};
                  perms.forEach(p => { permsObj[p] = true; });
                  perms = permsObj;
                }
              } catch (e) {
                console.error('Error parsing permissions:', e);
                perms = {};
              }
            }
            console.log('Setting permissions:', perms);
            setPermissions(perms);
          }
        } else {
          console.log('No shop found for user - userShop is:', userShop);
          setShop(null);
          setShopId(null);
          setUserRole(null);
          setPermissions({});
        }
      } catch (error) {
        console.error('Error loading shop:', error);
        setShop(null);
        setShopId(null);
        setUserRole(null);
        setPermissions({});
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
          const userShop = await getShopByUser();
          if (userShop && !shop) {
            // User just joined a shop, update state
            setShop(userShop);
            setShopId(userShop.id);
            
            if (userShop.role === 'owner' || userShop.owner_id === currentUser.id) {
              setUserRole('owner');
              setPermissions({ all: true });
            } else {
              setUserRole('employee');
              // Parse permissions if it's an array and convert to object
              let perms = userShop.permissions || {};
              if (Array.isArray(perms)) {
                const permsObj = {};
                perms.forEach(p => { permsObj[p] = true; });
                perms = permsObj;
              }
              setPermissions(perms);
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
          console.log('Shop permissions:', userShop.permissions);
          setShop(userShop);
          setShopId(userShop.id);
          
          // Determine user role
          if (userShop.role === 'owner' || userShop.ownerId === currentUser.uid || userShop.owner_id === currentUser.id) {
            console.log('User is shop owner');
            setUserRole('owner');
            setPermissions({ all: true }); // Owners have all permissions
          } else {
            console.log('User is employee');
            console.log('Employee permissions from userShop.permissions:', userShop.permissions);
            setUserRole('employee');
            // Get employee permissions from the shop data - parse if it's an array
            let employeePermissions = userShop.permissions || {};
            if (Array.isArray(employeePermissions)) {
              const permsObj = {};
              employeePermissions.forEach(p => { permsObj[p] = true; });
              employeePermissions = permsObj;
            }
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

  // Helper function to check if user has a specific permission
  const hasPermission = (permission) => {
    if (userRole === 'owner') return true; // Owners have all permissions
    
    // Handle different permission formats
    if (Array.isArray(permissions)) {
      // Array format: ['view_bills', 'create_bills']
      return permissions.includes(permission) || permissions.includes('all');
    } else if (typeof permissions === 'object' && permissions !== null) {
      // Object format: {view_bills: true, create_bills: false}
      return permissions[permission] === true || permissions.all === true;
    }
    
    return false;
  };

  const value = {
    shop,
    shopId,
    loading,
    userRole,
    permissions,
    hasPermission,
    createNewShop,
    refreshShopData
  };

  return (
    <ShopContext.Provider value={value}>
      {children}
    </ShopContext.Provider>
  );
};
