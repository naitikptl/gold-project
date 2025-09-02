import { 
  collection, 
  addDoc, 
  getDocs, 
  doc, 
  getDoc, 
  query, 
  where, 
  updateDoc,
  Timestamp 
} from 'firebase/firestore';
import { db } from '../config/firebase';

// Utility function to normalize phone numbers for Indian mobile numbers
export const normalizePhoneNumber = (phoneNumber) => {
  // Handle null, undefined, or non-string inputs
  if (!phoneNumber) {
    return '';
  }
  
  // Convert to string if it's a number
  const phoneStr = String(phoneNumber);
  
  // Remove all non-digit characters first
  const digitsOnly = phoneStr.replace(/\D/g, '');
  
  // Handle Indian phone numbers
  if (digitsOnly.length === 0) {
    return '';
  }
  
  // Remove country code if present (+91)
  let normalized = digitsOnly;
  if (normalized.startsWith('91') && normalized.length === 12) {
    // Remove +91 country code
    normalized = normalized.substring(2);
  }
  
  // Remove leading zero for 11-digit numbers (convert to 10-digit)
  if (normalized.length === 11 && normalized.startsWith('0')) {
    normalized = normalized.substring(1);
  }
  
  // For Indian mobile numbers, ensure it's 10 digits and starts with 6,7,8,9
  if (normalized.length === 10 && /^[6789]/.test(normalized)) {
    return normalized;
  }
  
  // For shorter numbers, return as-is (still being typed)
  if (normalized.length < 10) {
    // Remove leading zeros for partial numbers
    return normalized.replace(/^0+/, '') || '0';
  }
  
  // For other formats, remove leading zeros as fallback
  const withoutLeadingZeros = normalized.replace(/^0+/, '');
  return withoutLeadingZeros || '0';
};

// Create or update customer record
export const createOrUpdateCustomer = async (
  phoneNumber,
  name,
  email,
  address,
  shopId,
  createdBy
) => {
  try {
    // Normalize phone number to remove leading zeros
    const normalizedPhone = normalizePhoneNumber(phoneNumber);
    
    // Check if customer already exists for this shop
    const existingCustomer = await getCustomerByPhone(normalizedPhone, shopId);
    
    if (existingCustomer) {
      // Update existing customer
      const customerRef = doc(db, 'customers', existingCustomer.id);
      
      const updatedData = {
        name,
        email: email || existingCustomer.email,
        address: address || existingCustomer.address,
        updatedAt: Timestamp.now(),
        lastVisit: Timestamp.now()
      };
      
      await updateDoc(customerRef, updatedData);
      
      return {
        ...existingCustomer,
        ...updatedData
      };
    } else {
      // Create new customer
      const customerData = {
        phoneNumber: normalizedPhone,
        name,
        email,
        address,
        shopId,
        createdBy,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
        totalBills: 0,
        totalSpent: 0,
        lastVisit: Timestamp.now()
      };
      
      const docRef = await addDoc(collection(db, 'customers'), customerData);
      
      return {
        id: docRef.id,
        ...customerData
      };
    }
  } catch (error) {
    console.error('Error creating/updating customer:', error);
    throw new Error(`Failed to create/update customer: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

// Get customer by phone number
export const getCustomerByPhone = async (phoneNumber, shopId) => {
  try {
    // Normalize phone number
    const normalizedPhone = normalizePhoneNumber(phoneNumber);
    
    const q = query(
      collection(db, 'customers'),
      where('shopId', '==', shopId),
      where('phoneNumber', '==', normalizedPhone)
    );
    
    const querySnapshot = await getDocs(q);
    
    if (querySnapshot.empty) {
      return null;
    }
    
    const customerDoc = querySnapshot.docs[0];
    const customer = { id: customerDoc.id, ...customerDoc.data() };
    
    return customer;
  } catch (error) {
    console.error('Error getting customer by phone:', error);
    throw error;
  }
};

// Get customer's complete bill history
export const getCustomerBillHistory = async (phoneNumber, shopId) => {
  try {
    // Normalize phone number to remove leading zeros
    const normalizedPhone = normalizePhoneNumber(phoneNumber);
    
    // Get customer info
    const customer = await getCustomerByPhone(normalizedPhone, shopId);
    if (!customer) {
      return null;
    }
    
    // Get all bills for this customer
    const billsQuery = query(
      collection(db, 'bills'),
      where('shopId', '==', shopId),
      where('customerPhone', '==', normalizedPhone)
    );
    
    const billsSnapshot = await getDocs(billsQuery);
    const bills = billsSnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        billNumber: data.billNumber,
        date: data.date,
        totalPrice: data.totalPrice,
        totalWeight: data.totalWeight,
        goldItems: data.goldItems.map((item) => ({
          name: item.name,
          weight: item.weight,
          purity: item.purity
        }))
      };
    }).sort((a, b) => b.date.seconds - a.date.seconds); // Sort by date descending
    
    
    return {
      customer,
      bills
    };
  } catch (error) {
    console.error('Error getting customer bill history:', error);
    throw error;
  }
};

// Update customer statistics after bill creation
export const updateCustomerStats = async (customerId, billAmount) => {
  try {
    
    const customerRef = doc(db, 'customers', customerId);
    const customerDoc = await getDoc(customerRef);
    
    if (!customerDoc.exists()) {
      throw new Error('Customer not found');
    }
    
    const currentData = customerDoc.data();
    
    await updateDoc(customerRef, {
      totalBills: currentData.totalBills + 1,
      totalSpent: currentData.totalSpent + billAmount,
      lastVisit: Timestamp.now(),
      updatedAt: Timestamp.now()
    });
    
  } catch (error) {
    console.error('Error updating customer stats:', error);
    throw error;
  }
};

// Get all customers for a shop (debug function)
export const getAllCustomersForShop = async (shopId) => {
  try {
    
    const q = query(
      collection(db, 'customers'),
      where('shopId', '==', shopId)
    );
    
    const querySnapshot = await getDocs(q);
    const customers = [];
    
    querySnapshot.forEach((doc) => {
      customers.push({ id: doc.id, ...doc.data() });
    });
    
    // Sort by lastVisit in memory
    customers.sort((a, b) => {
      const aTime = a.lastVisit?.toDate?.() || new Date(0);
      const bTime = b.lastVisit?.toDate?.() || new Date(0);
      return bTime - aTime; // Descending order
    });
    
    customers.forEach((customer, index) => {
    });
    
    return customers;
  } catch (error) {
    console.error('Error getting all customers for shop:', error);
    throw error;
  }
};

// Get all customers for a shop
export const getAllCustomers = async (shopId) => {
  try {
    
    const q = query(
      collection(db, 'customers'),
      where('shopId', '==', shopId)
    );
    
    const querySnapshot = await getDocs(q);
    const customers = [];
    
    querySnapshot.forEach((doc) => {
      customers.push({ id: doc.id, ...doc.data() });
    });
    
    // Sort by lastVisit in memory
    customers.sort((a, b) => {
      const aTime = a.lastVisit?.toDate?.() || new Date(0);
      const bTime = b.lastVisit?.toDate?.() || new Date(0);
      return bTime - aTime; // Descending order
    });
    
    return customers;
  } catch (error) {
    console.error('Error getting all customers:', error);
    return []; // Return empty array instead of throwing
  }
};

// Legacy functions for compatibility
export const createCustomer = createOrUpdateCustomer;

export const updateCustomer = async (customerId, updates) => {
  try {
    const customerRef = doc(db, 'customers', customerId);
    await updateDoc(customerRef, {
      ...updates,
      updatedAt: Timestamp.now()
    });
  } catch (error) {
    console.error('Error updating customer:', error);
    throw error;
  }
};

export const getCustomersByUser = async (userId) => {
  try {
    const q = query(
      collection(db, 'customers'),
      where('userId', '==', userId)
    );
    
    const querySnapshot = await getDocs(q);
    const customers = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    // Sort by createdAt in memory
    customers.sort((a, b) => {
      const aTime = a.createdAt?.toDate?.() || new Date(0);
      const bTime = b.createdAt?.toDate?.() || new Date(0);
      return bTime - aTime; // Descending order
    });
    
    return customers;
  } catch (error) {
    console.error('Error getting customers by user:', error);
    throw error;
  }
};

// Export all functions as a service object
export const customerService = {
  normalizePhoneNumber,
  createOrUpdateCustomer,
  getCustomerByPhone,
  getCustomerBillHistory,
  updateCustomerStats,
  getAllCustomersForShop,
  getAllCustomers,
  createCustomer,
  updateCustomer,
  getCustomersByUser
};

export default customerService;
