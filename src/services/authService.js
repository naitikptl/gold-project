import apiRequest from './apiConfig';

// Authentication Service
export const authService = {
  // Register new user
  register: async (userData) => {
    try {
      const result = await apiRequest('/api/auth?endpoint=register', {
        method: 'POST',
        body: JSON.stringify(userData)
      });
      
      // Store token in localStorage
      if (result.token) {
        localStorage.setItem('authToken', result.token);
        localStorage.setItem('user', JSON.stringify(result.user));
      }
      
      return result;
    } catch (error) {
      console.error('Registration failed:', error);
      throw error;
    }
  },

  // Login user
  login: async (email, password) => {
    try {
      const result = await apiRequest('/api/auth?endpoint=login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      
      // Store token in localStorage
      if (result.token) {
        localStorage.setItem('authToken', result.token);
        localStorage.setItem('user', JSON.stringify(result.user));
      }
      
      return result;
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    }
  },

  // Logout user
  logout: async () => {
    try {
      // Call backend to destroy PHP session
      await apiRequest('/api/auth?endpoint=logout', {
        method: 'POST'
      });
    } catch (error) {
      console.error('Logout API call failed:', error);
      // Continue with local cleanup even if API fails
    }
    
    // Clear local storage
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
  },

  // Get current user from localStorage
  getCurrentUser: () => {
    try {
      const user = localStorage.getItem('user');
      return user ? JSON.parse(user) : null;
    } catch (error) {
      console.error('Error getting current user:', error);
      return null;
    }
  },

  // Check if user is authenticated
  isAuthenticated: () => {
    const token = localStorage.getItem('authToken');
    return !!token;
  },

  // Verify token with server
  verifyToken: async () => {
    try {
      const result = await apiRequest('/api/auth?endpoint=verify-token');
      return result;
    } catch (error) {
      console.error('Token verification failed:', error);
      // Don't automatically logout on verification failure
      // Let the calling code decide what to do
      return null;
    }
  },

  // Get user profile
  getProfile: async () => {
    try {
      const result = await apiRequest('/api/auth?endpoint=profile');
      return result;
    } catch (error) {
      console.error('Failed to get profile:', error);
      throw error;
    }
  },

  // Check if user exists by email
  checkUserExists: async (email) => {
    try {
      // Try to get user info - if it fails, user doesn't exist
      const result = await apiRequest(`/api/auth?endpoint=check-user&email=${encodeURIComponent(email)}`);
      return result.exists;
    } catch (error) {
      // If endpoint doesn't exist, return false
      return false;
    }
  },

  // Login with token (for employees)
  loginWithToken: async (token) => {
    try {
      const result = await apiRequest('/api/auth?endpoint=login-with-token', {
        method: 'POST',
        body: JSON.stringify({ token })
      });
      
      // Store token in localStorage
      if (result.token) {
        localStorage.setItem('authToken', result.token);
        localStorage.setItem('user', JSON.stringify(result.user));
      }
      
      return result;
    } catch (error) {
      console.error('Token login failed:', error);
      throw error;
    }
  },

  // Employee login with email and token (reusable)
  employeeLogin: async (email, token) => {
    try {
      const result = await apiRequest('/api/auth?endpoint=employee-login', {
        method: 'POST',
        body: JSON.stringify({ email, token })
      });
      
      return result;
    } catch (error) {
      console.error('Employee login failed:', error);
      throw error;
    }
  },

  // Employee registration with token (one-time)
  employeeRegister: async (data) => {
    try {
      const result = await apiRequest('/api/auth?endpoint=employee-register', {
        method: 'POST',
        body: JSON.stringify(data)
      });
      
      return result;
    } catch (error) {
      console.error('Employee registration failed:', error);
      throw error;
    }
  }
};

export default authService;