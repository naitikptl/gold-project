import apiRequest from './apiConfig';

export const createBill = async (billData) => {
  try {
    const bill = {
      ...billData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    const result = await apiRequest('/api/bills?endpoint=create', {
      method: 'POST',
      body: JSON.stringify(bill)
    });
    
    return result;
  } catch (error) {
    console.error('Error creating bill:', error);
    throw error;
  }
};

export const getBillById = async (billId) => {
  try {
    const result = await apiRequest(`/api/bills?endpoint=get&id=${billId}`);
    return result;
  } catch (error) {
    console.error('Error getting bill:', error);
    throw error;
  }
};

export const getBillsByShop = async (shopId) => {
  try {
    console.log('getBillsByShop: Starting with shopId:', shopId);
    const result = await apiRequest(`/api/bills?endpoint=shop&shopId=${shopId}`);
    console.log('getBillsByShop: Found', result.length, 'bills');
    return result;
  } catch (error) {
    console.error('Error getting bills by shop:', error);
    return []; // Return empty array instead of throwing
  }
};

export const getBillsByCustomer = async (customerPhone, shopId) => {
  try {
    const result = await apiRequest(`/api/bills?endpoint=customer&customerPhone=${encodeURIComponent(customerPhone)}&shopId=${shopId}`);
    return result;
  } catch (error) {
    console.error('Error getting bills by customer:', error);
    throw error;
  }
};

export const generateBillNumber = async (shopId) => {
  try {
    const result = await apiRequest(`/api/bills?endpoint=generate-number&shopId=${shopId}`);
    return result.billNumber;
  } catch (error) {
    console.error('Error generating bill number:', error);
    // Fallback to timestamp-based number
    return `BILL-${Date.now().toString().slice(-6)}`;
  }
};

export const getBillsByUser = async (userId) => {
  try {
    const result = await apiRequest('/api/bills?endpoint=user');
    return result;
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
