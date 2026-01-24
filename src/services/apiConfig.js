// API Configuration
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

console.log('Environment Variables:', import.meta.env);
console.log('API_BASE_URL:', API_BASE_URL);

// Get auth token from localStorage
const getAuthToken = () => localStorage.getItem('authToken');

// Decode JWT token without verification (client-side check)
const decodeToken = (token) => {
  try {
    if (!token) return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    return payload;
  } catch (error) {
    console.error('Error decoding token:', error);
    return null;
  }
};

// Check if token is expired
const isTokenExpired = (token) => {
  const decoded = decodeToken(token);
  if (!decoded || !decoded.exp) return true;
  return decoded.exp * 1000 < Date.now();
};

// Clear authentication data
const clearAuth = () => {
  localStorage.removeItem('authToken');
  localStorage.removeItem('user');
};

// API request helper
const apiRequest = async (endpoint, options = {}) => {
  const token = getAuthToken();
  
  // Check if token exists and is expired
  if (token && isTokenExpired(token)) {
    console.warn('Token expired, clearing authentication');
    clearAuth();
    // Redirect to login page
    if (window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
    throw new Error('Token expired. Please log in again.');
  }
  
  const url = `${API_BASE_URL}${endpoint}`;
  
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers
    },
    ...options
  };

  try {
    console.log('Making API request to:', url);
    console.log('Request config:', config);
    
    const response = await fetch(url, config);
    
    // Handle error responses by extracting the error message
    if (!response.ok) {
      let errorMessage = `HTTP error! status: ${response.status}`;
      try {
        const errorData = await response.json();
        if (errorData.message) {
          errorMessage = errorData.message;
        }
      } catch (jsonError) {
        console.log('Could not parse error response as JSON');
      }
      
      // Handle 401 Unauthorized - token invalid or expired
      if (response.status === 401) {
        console.warn('Received 401 Unauthorized, clearing authentication');
        clearAuth();
        // Redirect to login page
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
      
      throw new Error(errorMessage);
    }
    
    const data = await response.json();
    console.log('API response:', data);
    
    if (!data.success) {
      throw new Error(data.message || 'API request failed');
    }
    
    return data.data;
  } catch (error) {
    console.error('API request failed:', error);
    console.error('Request URL:', url);
    console.error('Request config:', config);
    throw error;
  }
};

export default apiRequest;