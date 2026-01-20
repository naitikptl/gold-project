import apiRequest from './apiConfig';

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
    
    // Try to get existing customer first
    try {
      const existingCustomer = await getCustomerByPhone(normalizedPhone, shopId);
      
      if (existingCustomer && existingCustomer.id) {
        // Customer exists, just return it (don't update)
        console.log('Customer already exists, returning existing customer:', existingCustomer);
        return existingCustomer;
      }
    } catch (error) {
      // Customer doesn't exist, continue to create
      console.log('Customer not found, will create new one');
    }
    
    // Create new customer
    const customerData = {
      phoneNumber: normalizedPhone,
      fullName: name,
      email,
      address,
      shopId
    };
    
    const result = await apiRequest('/api/customers?endpoint=create', {
      method: 'POST',
      body: JSON.stringify(customerData)
    });
    
    return result;
  } catch (error) {
    // If error is "already exists", try to fetch and return the existing customer
    if (error.message && error.message.includes('already exists')) {
      console.log('Customer creation failed due to duplicate, fetching existing customer');
      try {
        const normalizedPhone = normalizePhoneNumber(phoneNumber);
        const existingCustomer = await getCustomerByPhone(normalizedPhone, shopId);
        if (existingCustomer && existingCustomer.id) {
          return existingCustomer;
        }
      } catch (fetchError) {
        console.error('Error fetching existing customer:', fetchError);
      }
    }
    console.error('Error creating/updating customer:', error);
    throw error;
  }
};

// Get customer by phone number
export const getCustomerByPhone = async (phoneNumber, shopId) => {
  try {
    const normalizedPhone = normalizePhoneNumber(phoneNumber);
    const result = await apiRequest(`/api/customers?endpoint=by-phone&shopId=${shopId}&phoneNumber=${normalizedPhone}`);
    return result;
  } catch (error) {
    console.error('Error getting customer by phone:', error);
    return null;
  }
};

// Search customers
export const searchCustomers = async (shopId, query) => {
  try {
    const result = await apiRequest(`/api/customers?endpoint=search&shopId=${shopId}&query=${encodeURIComponent(query)}`);
    return result;
  } catch (error) {
    console.error('Error searching customers:', error);
    return [];
  }
};

// Get customer history
export const getCustomerHistory = async (phoneNumber, shopId) => {
  try {
    const normalizedPhone = normalizePhoneNumber(phoneNumber);
    const result = await apiRequest(`/api/customers?endpoint=history&shopId=${shopId}&phoneNumber=${normalizedPhone}`);
    return result;
  } catch (error) {
    console.error('Error getting customer history:', error);
    throw error;
  }
};

// Get customer's complete bill history
export const getCustomerBillHistory = async (phoneNumber, shopId) => {
  try {
    return await getCustomerHistory(phoneNumber, shopId);
  } catch (error) {
    console.error('Error getting customer bill history:', error);
    throw error;
  }
};

// Get all customers for a shop
export const getAllCustomersForShop = async (shopId, limit = 50, offset = 0) => {
  try {
    console.log('getAllCustomersForShop called with shopId:', shopId, 'limit:', limit, 'offset:', offset);
    const result = await apiRequest(`/api/customers?endpoint=shop&shopId=${shopId}&limit=${limit}&offset=${offset}`);
    console.log('getAllCustomersForShop result:', result);
    console.log('Customers array:', result?.customers);
    console.log('Total count:', result?.total);
    
    // apiRequest already extracts data.data, so result is the data object
    // which contains { customers: [...], total: number, limit: number, offset: number }
    return result?.customers || [];
  } catch (error) {
    console.error('Error getting all customers for shop:', error);
    return [];
  }
};

// Get all customers (alias for getAllCustomersForShop)
export const getAllCustomers = async (shopId) => {
  try {
    return await getAllCustomersForShop(shopId);
  } catch (error) {
    console.error('Error getting all customers:', error);
    return [];
  }
};

// Update customer statistics after bill creation (handled by backend automatically)
export const updateCustomerStats = async (customerId, billAmount) => {
  try {
    // This is now handled automatically by the backend when creating bills
    console.log('Customer stats updated automatically by backend');
    return true;
  } catch (error) {
    console.error('Error updating customer stats:', error);
    throw error;
  }
};

// Create customer (alias)
export const createCustomer = createOrUpdateCustomer;

// Update customer
export const updateCustomer = async (customerId, updates) => {
  try {
    const result = await apiRequest('/api/customers?endpoint=update', {
      method: 'PUT',
      body: JSON.stringify({ id: customerId, ...updates })
    });
    return result;
  } catch (error) {
    console.error('Error updating customer:', error);
    throw error;
  }
};

// Get customers by user (returns all customers from user's shops)
export const getCustomersByUser = async (userId) => {
  try {
    // This would require getting user's shops first, then customers
    // For now, return empty array as this isn't implemented in backend
    console.log('getCustomersByUser not implemented yet');
    return [];
  } catch (error) {
    console.error('Error getting customers by user:', error);
    return [];
  }
};

// Recalculate all customer stats for a shop
export const recalculateCustomerStats = async (shopId) => {
  try {
    console.log('Recalculating customer stats for shop:', shopId);
    const result = await apiRequest(`/api/customers?endpoint=recalculate-stats&shopId=${shopId}`, {
      method: 'POST'
    });
    console.log('Stats recalculated successfully:', result);
    return result;
  } catch (error) {
    console.error('Error recalculating customer stats:', error);
    throw error;
  }
};

// Export all functions as a service object
export const customerService = {
  normalizePhoneNumber,
  createOrUpdateCustomer,
  getCustomerByPhone,
  getCustomerBillHistory,
  getCustomerHistory,
  searchCustomers,
  updateCustomerStats,
  getAllCustomersForShop,
  getAllCustomers,
  createCustomer,
  updateCustomer,
  getCustomersByUser,
  recalculateCustomerStats
};

export default customerService;
