import apiRequest from './apiConfig';

export const createShop = async (shopData) => {
  try {
    const shop = {
      ...shopData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    const result = await apiRequest('/api/shops?endpoint=create', {
      method: 'POST',
      body: JSON.stringify(shop)
    });
    
    return result;
  } catch (error) {
    console.error('Error creating shop:', error);
    throw error;
  }
};

export const getShopById = async (shopId) => {
  try {
    const result = await apiRequest(`/api/shops?endpoint=get&shopId=${shopId}`);
    return result;
  } catch (error) {
    console.error('Error getting shop:', error);
    throw error;
  }
};

export const getShopByOwner = async (ownerId) => {
  try {
    console.log('Searching for shop with ownerId:', ownerId);
    const result = await apiRequest('/api/shops?endpoint=by-owner');
    return result;
  } catch (error) {
    console.error('Error getting shop by owner:', error);
    return null;
  }
};

export const updateShop = async (shopData) => {
  try {
    const result = await apiRequest('/api/shops?endpoint=update', {
      method: 'PUT',
      body: JSON.stringify(shopData)
    });
    return result;
  } catch (error) {
    console.error('Error updating shop:', error);
    throw error;
  }
};

export const getUserShops = async () => {
  try {
    const result = await apiRequest('/api/shops?endpoint=user-shops');
    return result;
  } catch (error) {
    console.error('Error getting user shops:', error);
    return [];
  }
};

export const createEmployeeToken = async (shopId, employeeName, employeePhone) => {
  try {
    const result = await apiRequest('/api/shops?endpoint=create-employee-token', {
      method: 'POST',
      body: JSON.stringify({
        shopId,
        employeeName,
        employeePhone
      })
    });
    return result;
  } catch (error) {
    console.error('Error creating employee token:', error);
    throw error;
  }
};

export const validateEmployeeToken = async (token) => {
  try {
    const result = await apiRequest(`/api/shops?endpoint=validate-token&token=${token}`);
    return result;
  } catch (error) {
    console.error('Error validating token:', error);
    throw error;
  }
};

export const joinShopWithToken = async (token) => {
  try {
    const result = await apiRequest('/api/shops?endpoint=join', {
      method: 'POST',
      body: JSON.stringify({ token })
    });
    return result;
  } catch (error) {
    console.error('Error joining shop:', error);
    throw error;
  }
};

export const getShopEmployees = async (shopId) => {
  try {
    const result = await apiRequest(`/api/shops?endpoint=employees&shopId=${shopId}`);
    return result;
  } catch (error) {
    console.error('Error getting shop employees:', error);
    return [];
  }
};

// Legacy function aliases for compatibility
export const generateInviteCode = createEmployeeToken;
export const joinShopWithCode = joinShopWithToken;
export const joinShopWithEmployeeToken = joinShopWithToken;
export const getShopByUser = getUserShops;

// Export service object
export const shopService = {
  createShop,
  getShopById,
  getShopByOwner,
  updateShop,
  getUserShops,
  createEmployeeToken,
  validateEmployeeToken,
  joinShopWithToken,
  getShopEmployees,
  generateInviteCode,
  joinShopWithCode,
  joinShopWithEmployeeToken,
  getShopByUser
};

export default shopService;
