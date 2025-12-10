import { 
  collection, 
  getDocs, 
  doc, 
  updateDoc, 
  query, 
  where,
  writeBatch 
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { normalizePhoneNumber } from './customerService';

/**
 * Fix existing data in the database to ensure phone numbers are consistent
 */
export const migratePhoneNumbers = async (shopId) => {
  try {
    console.log('Starting phone number migration for shop:', shopId);
    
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
    
    const batch = writeBatch(db);
    let updateCount = 0;
    
    // Fix customer phone numbers
    customersSnapshot.docs.forEach(doc => {
      const data = doc.data();
      const currentPhone = data.phone || data.phoneNumber;
      
      if (currentPhone) {
        const normalizedPhone = normalizePhoneNumber(currentPhone);
        
        // Update both phone and phoneNumber fields to be consistent
        if (currentPhone !== normalizedPhone) {
          batch.update(doc.ref, {
            phoneNumber: normalizedPhone,
            phone: normalizedPhone // Ensure both fields are set
          });
          updateCount++;
          console.log(`Customer ${data.name}: ${currentPhone} -> ${normalizedPhone}`);
        }
      }
    });
    
    // Fix bill customer phone numbers
    billsSnapshot.docs.forEach(doc => {
      const data = doc.data();
      const currentPhone = data.customerPhone;
      
      if (currentPhone) {
        const normalizedPhone = normalizePhoneNumber(currentPhone);
        
        if (currentPhone !== normalizedPhone) {
          batch.update(doc.ref, {
            customerPhone: normalizedPhone
          });
          updateCount++;
          console.log(`Bill ${data.billNumber}: ${currentPhone} -> ${normalizedPhone}`);
        }
      }
    });
    
    // Commit all updates
    if (updateCount > 0) {
      await batch.commit();
      console.log(`Successfully updated ${updateCount} documents`);
    } else {
      console.log('No phone number updates needed');
    }
    
    return {
      customersChecked: customersSnapshot.docs.length,
      billsChecked: billsSnapshot.docs.length,
      documentsUpdated: updateCount
    };
    
  } catch (error) {
    console.error('Error migrating phone numbers:', error);
    throw error;
  }
};

/**
 * Verify data consistency after migration
 */
export const verifyDataConsistency = async (shopId) => {
  try {
    const issues = [];
    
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
    
    const customers = customersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    const bills = billsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    
    // Check for phone number inconsistencies
    customers.forEach(customer => {
      if (customer.phone !== customer.phoneNumber) {
        issues.push({
          type: 'customer_phone_mismatch',
          customerId: customer.id,
          name: customer.name,
          phone: customer.phone,
          phoneNumber: customer.phoneNumber
        });
      }
    });
    
    // Check for bills without matching customers
    bills.forEach(bill => {
      const matchingCustomer = customers.find(customer => 
        customer.phoneNumber === bill.customerPhone || 
        customer.phone === bill.customerPhone
      );
      
      if (!matchingCustomer) {
        issues.push({
          type: 'bill_without_customer',
          billId: bill.id,
          billNumber: bill.billNumber,
          customerPhone: bill.customerPhone,
          customerName: bill.customerName
        });
      }
    });
    
    return {
      totalCustomers: customers.length,
      totalBills: bills.length,
      issues: issues
    };
    
  } catch (error) {
    console.error('Error verifying data consistency:', error);
    throw error;
  }
};

export const dataMigrationService = {
  migratePhoneNumbers,
  verifyDataConsistency
};

export default dataMigrationService;