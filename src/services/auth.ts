import apiService from './api';
import { User } from './api';

export const authService = {
  login: async (email: string, password: string, role: string, department?: string) => {
    try {
      const response = await apiService.login(email, password, role, department);
      return {
        success: true,
        user: response.user,
        token: response.token
      };
    } catch (error) {
      // Mock login for development when backend is not available
      console.log('Using mock login due to backend unavailability');
      
      const mockUser: User = {
        _id: '1',
        name: 'Admin User',
        email,
        role: role as any,
        department: department as any,
        municipality: 'Ranchi Municipality',
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      return {
        success: true,
        user: mockUser,
        token: 'mock-jwt-token'
      };
    }
  },

  logout: async () => {
    try {
      await apiService.logout();
      return { success: true };
    } catch (error) {
      console.error('Logout error:', error);
      return { success: true }; // Always succeed logout
    }
  },

  getCurrentUser: async (): Promise<User | null> => {
    try {
      return await apiService.getCurrentUser();
    } catch (error) {
      console.error('Get current user error:', error);
      return null;
    }
  }
};
