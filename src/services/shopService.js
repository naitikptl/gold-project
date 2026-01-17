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

export const getShopDetails = async (shopId) => {
  try {
    const result = await apiRequest(`/api/shops?endpoint=details&shopId=${shopId}`);
    return result;
  } catch (error) {
    console.error('Error getting shop details:', error);
    throw error;
  }
};

export const updateShop = async (shopId, shopData) => {
  try {
    const result = await apiRequest('/api/shops?endpoint=update', {
      method: 'PUT',
      body: JSON.stringify({ shopId, ...shopData })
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
    console.log('getUserShops result:', result);
    return result;
  } catch (error) {
    console.error('Error getting user shops:', error);
    return null;
  }
};

export const createEmployeeToken = async (shopId, employeeData) => {
  try {
    const result = await apiRequest('/api/shops?endpoint=create-employee-token', {
      method: 'POST',
      body: JSON.stringify({
        shopId,
        ...employeeData
      })
    });
    return result;
  } catch (error) {
    console.error('Error creating employee token:', error);
    throw error;
  }
};

export const revokeEmployeeToken = async (shopId, tokenId) => {
  try {
    const result = await apiRequest('/api/shops?endpoint=revoke-token', {
      method: 'POST',
      body: JSON.stringify({ shopId, tokenId })
    });
    return result;
  } catch (error) {
    console.error('Error revoking employee token:', error);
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

export const getShopAnalytics = async (shopId) => {
  try {
    const result = await apiRequest(`/api/shops?endpoint=analytics&shopId=${shopId}`);
    return result;
  } catch (error) {
    console.error('Error getting shop analytics:', error);
    throw error;
  }
};

// Legacy function aliases for compatibility
export const generateInviteCode = createEmployeeToken;
export const joinShopWithCode = joinShopWithToken;
export const joinShopWithEmployeeToken = joinShopWithToken;
export const getShopByUser = getUserShops;

// Export service object
const shopService = {
  createShop,
  getShopById,
  getShopByOwner,
  getShopDetails,
  updateShop,
  getUserShops,
  createEmployeeToken,
  revokeEmployeeToken,
  validateEmployeeToken,
  joinShopWithToken,
  getShopEmployees,
  getShopAnalytics,
  generateInviteCode,
  joinShopWithCode,
  joinShopWithEmployeeToken,
  getShopByUser
};

export default shopService;