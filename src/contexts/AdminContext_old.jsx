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
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setLoading(true);
      try {
        if (user) {
          console.log('Auth state changed - user exists:', user.uid);
          // Check if user is a shop owner
          const ownerDoc = await getDoc(doc(db, 'shopOwners', user.uid));
          console.log('Owner document exists:', ownerDoc.exists());
          
          if (ownerDoc.exists()) {
            console.log('Setting admin user and shop owner data');
            setAdminUser(user);
            setShopOwnerData(ownerDoc.data());
          } else {
            // User exists but not a shop owner
            console.log('User not a shop owner, clearing admin data');
            setAdminUser(null);
            setShopOwnerData(null);
          }
        } else {
          console.log('No authenticated user');
          setAdminUser(null);
          setShopOwnerData(null);
        }
      } catch (error) {
        console.error('Error checking admin status:', error);
        setError('Failed to verify admin status');
        setAdminUser(null);
        setShopOwnerData(null);
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  // Admin login
  const adminLogin = async (email, password) => {
    try {
      setError('');
      const { user } = await signInWithEmailAndPassword(auth, email, password);
      
      // Verify user is a shop owner
      const ownerDoc = await getDoc(doc(db, 'shopOwners', user.uid));
      if (!ownerDoc.exists()) {
        await signOut(auth);
        throw new Error('Access denied. This account is not registered as a shop owner.');
      }
      
      return user;
    } catch (error) {
      setError(error.message);
      throw error;
    }
  };

  // Register new shop owner
  const registerShopOwner = async (ownerData) => {
    try {
      setError('');
      const { email, password, shopName, ownerName, phone, address } = ownerData;
      
      // Create user account
      const { user } = await createUserWithEmailAndPassword(auth, email, password);
      
      // Generate shop code for employees
      const shopCode = generateShopCode();
      
      // Create shop owner record
      const shopOwnerRecord = {
        uid: user.uid,
        email: user.email,
        ownerName,
        shopName,
        phone,
        address,
        shopCode,
        role: 'shop_owner',
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
        isActive: true,
        employeeTokens: [],
        maxEmployees: 10 // Default limit
      };
      
      await setDoc(doc(db, 'shopOwners', user.uid), shopOwnerRecord);
      
      // Create corresponding shop record for employees
      const shopRecord = {
        id: user.uid,
        name: shopName,
        address,
        phoneNumber: phone,
        email: user.email,
        ownerId: user.uid,
        shopCode,
        createdAt: Timestamp.now(),
        isActive: true
      };
      
      await setDoc(doc(db, 'shops', user.uid), shopRecord);
      
      setShopOwnerData(shopOwnerRecord);
      return user;
    } catch (error) {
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

      const { employeeName, employeeEmail, permissions } = employeeData;
      
      // Check if we haven't exceeded employee limit
      if (shopOwnerData.employeeTokens.length >= shopOwnerData.maxEmployees) {
        throw new Error('Maximum employee limit reached');
      }
      
      // Generate unique token
      const token = generateEmployeeTokenCode();
      
      const employeeToken = {
        token,
        employeeName,
        employeeEmail,
        permissions: permissions || ['create_bills', 'view_customers'],
        createdAt: Timestamp.now(),
        isActive: true,
        usedBy: null,
        usedAt: null
      };
      
      // Update shop owner record with new token
      const updatedTokens = [...(shopOwnerData.employeeTokens || []), employeeToken];
      await updateDoc(doc(db, 'shopOwners', adminUser.uid), {
        employeeTokens: updatedTokens,
        updatedAt: Timestamp.now()
      });
      
      // Update local state
      setShopOwnerData(prev => ({
        ...prev,
        employeeTokens: updatedTokens
      }));
      
      return token;
    } catch (error) {
      setError(error.message);
      throw error;
    }
  };

  // Revoke employee token
  const revokeEmployeeToken = async (token) => {
    try {
      if (!adminUser || !shopOwnerData) {
        throw new Error('Admin authentication required');
      }
      
      const updatedTokens = shopOwnerData.employeeTokens.map(t => 
        t.token === token ? { ...t, isActive: false, revokedAt: Timestamp.now() } : t
      );
      
      await updateDoc(doc(db, 'shopOwners', adminUser.uid), {
        employeeTokens: updatedTokens,
        updatedAt: Timestamp.now()
      });
      
      setShopOwnerData(prev => ({
        ...prev,
        employeeTokens: updatedTokens
      }));
    } catch (error) {
      setError(error.message);
      throw error;
    }
  };

  // Get shop analytics (for admin dashboard)
  const getShopAnalytics = async () => {
    try {
      if (!adminUser) {
        throw new Error('Admin authentication required');
      }

      // Get bills for this shop
      const billsQuery = query(
        collection(db, 'bills'),
        where('shopId', '==', adminUser.uid)
      );
      const billsSnapshot = await getDocs(billsQuery);
      
      // Get customers for this shop
      const customersQuery = query(
        collection(db, 'customers'),
        where('shopId', '==', adminUser.uid)
      );
      const customersSnapshot = await getDocs(customersQuery);
      
      const bills = billsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      const customers = customersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      // Calculate analytics
      const totalRevenue = bills.reduce((sum, bill) => sum + (bill.totalPrice || 0), 0);
      const totalWeight = bills.reduce((sum, bill) => sum + (bill.totalWeight || 0), 0);
      const totalBills = bills.length;
      const totalCustomers = customers.length;
      
      // Get recent bills (last 7 days)
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      
      const recentBills = bills.filter(bill => {
        const billDate = bill.createdAt?.toDate() || new Date(bill.date);
        return billDate >= sevenDaysAgo;
      });
      
      const weeklyRevenue = recentBills.reduce((sum, bill) => sum + (bill.totalPrice || 0), 0);
      
      return {
        totalRevenue,
        totalWeight,
        totalBills,
        totalCustomers,
        weeklyRevenue,
        recentBills: recentBills.slice(0, 10), // Last 10 bills
        activeEmployees: shopOwnerData?.employeeTokens?.filter(t => t.isActive && t.usedBy)?.length || 0
      };
    } catch (error) {
      setError(error.message);
      throw error;
    }
  };

  // Admin logout
  const adminLogout = async () => {
    try {
      await signOut(auth);
      setAdminUser(null);
      setShopOwnerData(null);
      setError('');
    } catch (error) {
      setError(error.message);
      throw error;
    }
  };

  // Update shop owner data
  const updateShopOwnerData = async (updateData) => {
    if (!adminUser) {
      throw new Error('Not authenticated as admin');
    }
    
    try {
      const ownerRef = doc(db, 'shopOwners', adminUser.uid);
      await updateDoc(ownerRef, {
        ...updateData,
        updatedAt: Timestamp.now()
      });
      console.log('Shop owner data updated successfully');
    } catch (error) {
      console.error('Error updating shop owner data:', error);
      throw error;
    }
  };

  // Refresh admin data
  const refreshAdminData = async () => {
    if (adminUser) {
      try {
        const ownerDoc = await getDoc(doc(db, 'shopOwners', adminUser.uid));
        if (ownerDoc.exists()) {
          setShopOwnerData(ownerDoc.data());
          console.log('Admin data refreshed successfully');
        }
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

// Utility functions
const generateShopCode = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

const generateEmployeeTokenCode = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = 'EMP-';
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

export default AdminContext;