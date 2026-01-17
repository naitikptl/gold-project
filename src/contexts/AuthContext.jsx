import React, { createContext, useContext, useState, useEffect } from 'react';
import authService from '../services/authService';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const signup = async (email, password, fullName, phoneNumber) => {
    try {
      const userData = { email, password, fullName, phoneNumber };
      const result = await authService.register(userData);
      if (result.user) {
        setCurrentUser(result.user);
        setIsAuthenticated(true);
      }
      return result;
    } catch (error) {
      console.error('Signup error:', error);
      throw error;
    }
  };

  const login = async (email, password) => {
    try {
      const result = await authService.login(email, password);
      if (result.user) {
        setCurrentUser(result.user);
        setIsAuthenticated(true);
      }
      return result;
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      await authService.logout();
      setCurrentUser(null);
      setIsAuthenticated(false);
    } catch (error) {
      console.error('Logout error:', error);
      throw error;
    }
  };

  // Phone authentication - placeholder for now
  const signupWithPhone = async (phoneNumber) => {
    throw new Error('Phone authentication not yet implemented with PHP backend');
  };

  const loginWithPhone = async (phoneNumber) => {
    throw new Error('Phone authentication not yet implemented with PHP backend');
  };

  const verifyPhone = async (verificationCode) => {
    throw new Error('Phone authentication not yet implemented with PHP backend');
  };

  useEffect(() => {
    const initAuth = async () => {
      try {
        if (authService.isAuthenticated()) {
          // Try to get fresh profile data
          try {
            const user = await authService.getProfile();
            setCurrentUser(user);
            setIsAuthenticated(true);
          } catch (profileError) {
            console.error('Failed to get profile, using cached user:', profileError);
            // Use cached user data from localStorage as fallback
            const cachedUser = authService.getCurrentUser();
            if (cachedUser) {
              setCurrentUser(cachedUser);
              setIsAuthenticated(true);
            } else {
              // No cached user, logout
              authService.logout();
              setCurrentUser(null);
              setIsAuthenticated(false);
            }
          }
        } else {
          setCurrentUser(null);
          setIsAuthenticated(false);
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
        setCurrentUser(null);
        setIsAuthenticated(false);
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  const value = {
    currentUser,
    loading,
    isAuthenticated,
    signup,
    login,
    logout,
    signupWithPhone,
    loginWithPhone,
    verifyPhone
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
