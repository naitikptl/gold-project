import React, { createContext, useContext, useState, useEffect } from 'react';
import authService from '../services/authService';
import shopService from '../services/shopService';

const AdminContext = createContext();

export const useAdmin = () => {
  const context = useContext(AdminContext);
  if (!context) {
    throw new Error('useAdmin must be used within an AdminProvider');
  }
  return context;
};

export const AdminProvider = ({ children }) => {
  const [adminUser, setAdminUser] = useState(null);
  const [shopOwnerData, setShopOwnerData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const initAdmin = async () => {
      try {
        if (authService.isAuthenticated()) {
          const user = await authService.getProfile();
          if (user.role === 'shop_owner') {
            setAdminUser(user);
            // Use getShopByOwner instead of getShopDetails
            const shopData = await shopService.getShopByOwner();
            setShopOwnerData(shopData);
          }
        }
      } catch (error) {
        console.error('Error initializing admin:', error);
        setError('Failed to verify admin status');
      } finally {
        setLoading(false);
      }
    };

    initAdmin();
  }, []);

  // Admin login
  const adminLogin = async (email, password) => {
    try {
      setError('');
      const result = await authService.login(email, password);
      
      if (result.user && result.user.role === 'shop_owner') {
        setAdminUser(result.user);
        const shopData = await shopService.getShopByOwner();
        setShopOwnerData(shopData);
        return result.user;
      } else {
        await authService.logout();
        throw new Error('Access denied. This account is not registered as a shop owner.');
      }
    } catch (error) {
      setError(error.message);
      throw error;
    }
  };

  // Admin logout
  const adminLogout = async () => {
    try {
      await authService.logout();
      setAdminUser(null);
      setShopOwnerData(null);
      // Redirect to admin login page
      window.location.href = '/admin/login';
    } catch (error) {
      setError(error.message);
      throw error;
    }
  };

  // Register new shop owner
  const registerShopOwner = async (ownerData) => {
    try {
      setError('');
      const { email, password, shopName, ownerName, phone, address, gstNumber } = ownerData;
      
      console.log('Starting shop owner registration...');
      console.log('Owner data:', { email, shopName, ownerName, phone, gstNumber });
      
      // Create user account with shop owner role
      const result = await authService.register({
        email,
        password,
        fullName: ownerName,
        phoneNumber: phone,
        role: 'shop_owner'
      });
      
      console.log('User registered successfully:', result.user);
      
      if (result.user) {
        // Create shop
        console.log('Creating shop with data:', {
          shopName,
          shopAddress: address,
          shopPhone: phone,
          shopEmail: email,
          gstNumber
        });
        
        const shopData = await shopService.createShop({
          shopName: shopName,
          shopAddress: address,
          shopPhone: phone,
          shopEmail: email,
          gstNumber: gstNumber,
          ownerId: result.user.id
        });
        
        console.log('Shop created successfully:', shopData);
        
        setAdminUser(result.user);
        setShopOwnerData(shopData);
        return result.user;
      }
    } catch (error) {
      console.error('Registration error in AdminContext:', error);
      setError(error.message);
      throw error;
    }
  };

  // Generate employee token
  const generateEmployeeToken = async (employeeData) => {
    try {
      if (!adminUser || !shopOwnerData) {
        throw new Error('Admin authentication required');
      }

      const result = await shopService.createEmployeeToken(shopOwnerData.id, employeeData);
      return result;
    } catch (error) {
      setError(error.message);
      throw error;
    }
  };

  // Revoke employee token
  const revokeEmployeeToken = async (tokenId) => {
    try {
      if (!adminUser || !shopOwnerData) {
        throw new Error('Admin authentication required');
      }

      await shopService.revokeEmployeeToken(shopOwnerData.id, tokenId);
    } catch (error) {
      setError(error.message);
      throw error;
    }
  };

  // Get shop analytics
  const getShopAnalytics = async () => {
    try {
      if (!adminUser || !shopOwnerData) {
        throw new Error('Admin authentication required');
      }

      return await shopService.getShopAnalytics(shopOwnerData.id);
    } catch (error) {
      setError(error.message);
      throw error;
    }
  };

  // Update shop owner data
  const updateShopOwnerData = async (updateData) => {
    try {
      if (!adminUser || !shopOwnerData) {
        throw new Error('Admin authentication required');
      }

      const updatedShop = await shopService.updateShop(shopOwnerData.id, updateData);
      setShopOwnerData(updatedShop);
      return updatedShop;
    } catch (error) {
      setError(error.message);
      throw error;
    }
  };

  // Refresh admin data
  const refreshAdminData = async () => {
    if (adminUser && shopOwnerData) {
      try {
        const shopData = await shopService.getShopDetails(shopOwnerData.id);
        setShopOwnerData(shopData);
        console.log('Admin data refreshed successfully');
      } catch (error) {
        console.error('Error refreshing admin data:', error);
      }
    }
  };

  const value = {
    adminUser,
    shopOwnerData,
    loading,
    error,
    adminLogin,
    adminLogout,
    registerShopOwner,
    generateEmployeeToken,
    revokeEmployeeToken,
    getShopAnalytics,
    updateShopOwnerData,
    refreshAdminData
  };

  return (
    <AdminContext.Provider value={value}>
      {children}
    </AdminContext.Provider>
  );
};

export default AdminContext;