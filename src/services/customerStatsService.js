import { 
  collection, 
  getDocs, 
  doc, 
  getDoc,
  updateDoc, 
  query, 
  where,
  Timestamp 
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { normalizePhoneNumber } from './customerService';

/**
 * Recalculate and update customer statistics based on actual bill data
 * This function is useful for fixing inconsistent customer stats
 */
export const recalculateCustomerStats = async (shopId) => {
  try {
    console.log('Starting customer stats recalculation for shop:', shopId);
    
    // Get all customers for the shop
    const customersQuery = query(
      collection(db, 'customers'),
      where('shopId', '==', shopId)
    );
    const customersSnapshot = await getDocs(customersQuery);
    
    // Get all bills for the shop
    const billsQuery = query(
      collection(db, 'bills'),
      where('shopId', '==', shopId)
    );
    const billsSnapshot = await getDocs(billsQuery);
    
    // Group bills by customer phone number
    const billsByCustomer = {};
    billsSnapshot.docs.forEach(doc => {
      const billData = doc.data();
      const normalizedPhone = normalizePhoneNumber(billData.customerPhone);
      
      if (!billsByCustomer[normalizedPhone]) {
        billsByCustomer[normalizedPhone] = [];
      }
      
      billsByCustomer[normalizedPhone].push({
        id: doc.id,
        ...billData
      });
    });
    
    // Update each customer's statistics
    const updatePromises = [];
    
    customersSnapshot.docs.forEach(doc => {
      const customerData = doc.data();
      const normalizedPhone = normalizePhoneNumber(customerData.phoneNumber || customerData.phone);
      
      const customerBills = billsByCustomer[normalizedPhone] || [];
      
      const totalBills = customerBills.length;
      const totalSpent = customerBills.reduce((sum, bill) => sum + (bill.totalPrice || 0), 0);
      
      // Find last purchase date
      let lastVisit = customerData.createdAt; // Default to creation date
      if (customerBills.length > 0) {
        const sortedBills = customerBills.sort((a, b) => {
          const aTime = a.createdAt?.toDate?.() || new Date(a.date || 0);
          const bTime = b.createdAt?.toDate?.() || new Date(b.date || 0);
          return bTime - aTime;
        });
        lastVisit = sortedBills[0].createdAt || sortedBills[0].date;
      }
      
      // Update customer document with correct stats
      const updatePromise = updateDoc(doc.ref, {
        totalBills,
        totalSpent,
        lastVisit: lastVisit instanceof Date ? Timestamp.fromDate(lastVisit) : lastVisit,
        updatedAt: Timestamp.now()
      });
      
      updatePromises.push(updatePromise);
      
      console.log(`Customer ${customerData.name} (${normalizedPhone}): ${totalBills} bills, ₹${totalSpent} spent`);
    });
    
    await Promise.all(updatePromises);
    
    console.log(`Successfully updated statistics for ${updatePromises.length} customers`);
    return {
      customersUpdated: updatePromises.length,
      totalBills: Object.values(billsByCustomer).flat().length
    };
    
  } catch (error) {
    console.error('Error recalculating customer stats:', error);
    throw error;
  }
};

/**
 * Update statistics for a single customer
 */
export const updateSingleCustomerStats = async (customerId, shopId) => {
  try {
    // Get customer data
    const customerRef = doc(db, 'customers', customerId);
    const customerSnap = await getDoc(customerRef);
    
    if (!customerSnap.exists()) {
      throw new Error('Customer not found');
    }
    
    const customerData = customerSnap.data();
    const normalizedPhone = normalizePhoneNumber(customerData.phoneNumber || customerData.phone);
    
    // Get all bills for this customer
    const billsQuery = query(
      collection(db, 'bills'),
      where('shopId', '==', shopId),
      where('customerPhone', '==', normalizedPhone)
    );
    const billsSnapshot = await getDocs(billsQuery);
    
    const bills = billsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    const totalBills = bills.length;
    const totalSpent = bills.reduce((sum, bill) => sum + (bill.totalPrice || 0), 0);
    
    // Find last purchase date
    let lastVisit = customerData.createdAt;
    if (bills.length > 0) {
      const sortedBills = bills.sort((a, b) => {
        const aTime = a.createdAt?.toDate?.() || new Date(a.date || 0);
        const bTime = b.createdAt?.toDate?.() || new Date(b.date || 0);
        return bTime - aTime;
      });
      lastVisit = sortedBills[0].createdAt || sortedBills[0].date;
    }
    
    // Update customer statistics
    await updateDoc(customerRef, {
      totalBills,
      totalSpent,
      lastVisit: lastVisit instanceof Date ? Timestamp.fromDate(lastVisit) : lastVisit,
      updatedAt: Timestamp.now()
    });
    
    return {
      totalBills,
      totalSpent,
      lastVisit
    };
    
  } catch (error) {
    console.error('Error updating single customer stats:', error);
    throw error;
  }
};

export const customerStatsService = {
  recalculateCustomerStats,
  updateSingleCustomerStats
};

export default customerStatsService;