import React, { createContext, useContext, useState, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import firebaseService from '../services/firebaseService';

export type UserRole = 'municipality_admin' | 'department_admin' | 'field_worker';
export type Department = 'water' | 'drainage' | 'electrical' | 'road' | 'others';

export interface User {
  id: string;
  _id?: string; // Optional for backward compatibility
  name: string;
  email: string;
  role: UserRole;
  department?: Department;
  municipality: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface UserContextType {
  user: User | null;
  setUser: (user: User | null) => void;
  isLoggedIn: boolean;
  login: (email: string, password: string, role: string, department?: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  setLoading: (loading: boolean) => void;
  loading: boolean;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export const UserProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loading, setLoading] = useState(false);

  // Initialize user state from storage on app start
  React.useEffect(() => {
    const initializeUser = async () => {
      try {
        const storedUser = await AsyncStorage.getItem('user');
        const storedToken = await AsyncStorage.getItem('authToken');
        
        if (storedUser && storedToken) {
          const userData = JSON.parse(storedUser);
          setUser(userData);
          setIsLoggedIn(true);
          console.log('✅ User restored from storage:', userData.role);
        }
      } catch (error) {
        console.error('Error initializing user:', error);
      }
    };

    initializeUser();
  }, []);

  const login = async (email: string, password: string, role: string, department?: string) => {
    try {
      setLoading(true);
      
      // Use Firebase service for authentication
      const response = await firebaseService.login(email, password, role, department);
      
      if (response.success && response.user) {
        console.log('✅ Firebase login successful');
        const userWithStringDates = {
          ...response.user,
          createdAt: response.user.createdAt.toISOString(),
          updatedAt: response.user.updatedAt.toISOString(),
        };
        setUser(userWithStringDates);
        setIsLoggedIn(true);
        return { success: true };
      }
      
      return { success: false, error: response.error || 'Login failed' };
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: 'Login failed' };
    } finally {
      setLoading(false);
    }
  };

  const getMockUserName = (role: string) => {
    switch (role) {
      case 'municipality_admin':
        return 'Municipality Admin';
      case 'department_admin':
        return 'Department Admin';
      case 'field_worker':
        return 'Field Worker';
      default:
        return 'Demo User';
    }
  };

  const logout = async () => {
    try {
      await AsyncStorage.removeItem('user');
      await AsyncStorage.removeItem('authToken');
      setUser(null);
      setIsLoggedIn(false);
      console.log('✅ User logged out successfully');
    } catch (error) {
      console.error('Error during logout:', error);
      // Still clear the state even if storage fails
      setUser(null);
      setIsLoggedIn(false);
    }
  };

  const value: UserContextType = {
    user,
    setUser,
    isLoggedIn,
    login,
    logout,
    setLoading,
    loading,
  };

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
};

export const useUser = (): UserContextType => {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};
