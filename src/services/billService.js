import { 
  collection, 
  addDoc, 
  getDocs, 
  doc, 
  getDoc, 
  query, 
  where, 
  limit,
  Timestamp
} from 'firebase/firestore';
import { db } from '../config/firebase';

export const createBill = async (billData) => {
  try {
    const bill = {
      ...billData,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    };
    
    const docRef = await addDoc(collection(db, 'bills'), bill);
    return { id: docRef.id, ...bill };
  } catch (error) {
    console.error('Error creating bill:', error);
    throw error;
  }
};

export const getBillById = async (billId) => {
  try {
    const billRef = doc(db, 'bills', billId);
    const billSnap = await getDoc(billRef);
    
    if (billSnap.exists()) {
      return { id: billSnap.id, ...billSnap.data() };
    } else {
      throw new Error('Bill not found');
    }
  } catch (error) {
    console.error('Error getting bill:', error);
    throw error;
  }
};

export const getBillsByShop = async (shopId) => {
  try {
    console.log('getBillsByShop: Starting with shopId:', shopId);
    const billsRef = collection(db, 'bills');
    const q = query(
      billsRef,
      where('shopId', '==', shopId)
    );
    
    const querySnapshot = await getDocs(q);
    const bills = [];
    
    querySnapshot.forEach((doc) => {
      bills.push({ id: doc.id, ...doc.data() });
    });
    
    console.log('getBillsByShop: Found', bills.length, 'bills');
    
    // Sort by createdAt in memory
    bills.sort((a, b) => {
      const aTime = a.createdAt?.toDate?.() || new Date(a.date || 0);
      const bTime = b.createdAt?.toDate?.() || new Date(b.date || 0);
      return bTime - aTime; // Descending order
    });
    
    return bills;
  } catch (error) {
    console.error('Error getting bills by shop:', error);
    return []; // Return empty array instead of throwing
  }
};

export const getBillsByCustomer = async (customerPhone, shopId) => {
  try {
    const billsRef = collection(db, 'bills');
    const q = query(
      billsRef,
      where('customerPhone', '==', customerPhone),
      where('shopId', '==', shopId)
    );
    
    const querySnapshot = await getDocs(q);
    const bills = [];
    
    querySnapshot.forEach((doc) => {
      bills.push({ id: doc.id, ...doc.data() });
    });
    
    // Sort by createdAt in memory
    bills.sort((a, b) => {
      const aTime = a.createdAt?.toDate?.() || new Date(a.date);
      const bTime = b.createdAt?.toDate?.() || new Date(b.date);
      return bTime - aTime; // Descending order
    });
    
    return bills;
  } catch (error) {
    console.error('Error getting bills by customer:', error);
    throw error;
  }
};

export const generateBillNumber = async (shopId) => {
  try {
    // Get all bills for this shop and find the highest bill number
    const billsRef = collection(db, 'bills');
    const q = query(
      billsRef,
      where('shopId', '==', shopId)
    );
    
    const querySnapshot = await getDocs(q);
    
    if (querySnapshot.empty) {
      return 'BILL-001';
    }
    
    // Find the highest bill number
    let highestNumber = 0;
    querySnapshot.docs.forEach(doc => {
      const data = doc.data();
      const billNumber = data.billNumber || 'BILL-000';
      if (billNumber.startsWith('BILL-')) {
        const number = parseInt(billNumber.split('-')[1] || '0');
        if (number > highestNumber) {
          highestNumber = number;
        }
      }
    });
    
    const newNumber = highestNumber + 1;
    return `BILL-${newNumber.toString().padStart(3, '0')}`;
  } catch (error) {
    console.error('Error generating bill number:', error);
    // Fallback to timestamp-based number
    return `BILL-${Date.now().toString().slice(-6)}`;
  }
};

export const getBillsByUser = async (userId) => {
  try {
    const q = query(
      collection(db, 'bills'),
      where('userId', '==', userId)
    );
    
    const querySnapshot = await getDocs(q);
    const bills = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    // Sort by createdAt in memory
    bills.sort((a, b) => {
      const aTime = a.createdAt?.toDate?.() || new Date(a.date);
      const bTime = b.createdAt?.toDate?.() || new Date(b.date);
      return bTime - aTime; // Descending order
    });
    
    return bills;
  } catch (error) {
    console.error('Error getting bills by user:', error);
    throw error;
  }
};

// Export all functions as a service object
export const billService = {
  createBill,
  getBillById,
  getBillsByShop,
  getBillsByCustomer,
  getBillsByUser,
  generateBillNumber
};
