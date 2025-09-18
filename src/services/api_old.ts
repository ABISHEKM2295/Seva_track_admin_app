import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Backend API configuration
const API_BASE_URL = 'http://localhost:5000/api'; // Local backend server
const MONGODB_URI = 'mongodb+srv://abishek:abishek123@cluster0.cdzk37l.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
apiClient.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('authToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Types
export interface User {
  _id: string;
  name: string;
  email: string;
  role: 'municipality_admin' | 'department_admin' | 'field_worker';
  department?: 'water' | 'drainage' | 'electrical' | 'road' | 'others';
  municipality: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Issue {
  _id: string;
  title: string;
  description: string;
  category: string;
  department: 'water' | 'drainage' | 'electrical' | 'road' | 'others';
  location: {
    address: string;
    coordinates: {
      latitude: number;
      longitude: number;
    };
  };
  status: 'pending' | 'assigned' | 'in_progress' | 'resolved' | 'rejected';
  priority: 'low' | 'medium' | 'high';
  reportedBy: {
    name: string;
    phone: string;
    email?: string;
  };
  assignedTo?: string;
  fieldWorkerId?: string;
  images: string[];
  completionImages?: string[];
  completionNotes?: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
}

export interface Department {
  _id: string;
  name: string;
  type: 'water' | 'drainage' | 'electrical' | 'road' | 'others';
  adminId: string;
  adminName: string;
  adminEmail: string;
  fieldWorkers: string[];
  municipality: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FieldWorker {
  _id: string;
  name: string;
  email: string;
  phone: string;
  department: 'water' | 'drainage' | 'electrical' | 'road' | 'others';
  municipality: string;
  assignedIssues: string[];
  completedIssues: string[];
  rating: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// API Service Class
class APIService {
  // Authentication
  async login(email: string, password: string, role: string, department?: string) {
    try {
      const response = await apiClient.post('/auth/login', {
        email,
        password,
        role,
        department,
      });
      
      if (response.data.token) {
        await AsyncStorage.setItem('authToken', response.data.token);
        await AsyncStorage.setItem('user', JSON.stringify(response.data.user));
      }
      
      return response.data;
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  }

  async logout() {
    try {
      await AsyncStorage.removeItem('authToken');
      await AsyncStorage.removeItem('user');
    } catch (error) {
      console.error('Logout error:', error);
    }
  }

  async getCurrentUser(): Promise<User | null> {
    try {
      const userStr = await AsyncStorage.getItem('user');
      return userStr ? JSON.parse(userStr) : null;
    } catch (error) {
      console.error('Get current user error:', error);
      return null;
    }
  }

  // Issues/Complaints Management
  async getIssues(filters?: {
    department?: string;
    status?: string;
    priority?: string;
    assignedTo?: string;
  }): Promise<Issue[]> {
    try {
      const response = await apiClient.get('/issues', { params: filters });
      return response.data.issues || [];
    } catch (error) {
      console.error('Get issues error:', error);
      return this.getMockIssues(filters);
    }
  }

  async createIssue(issueData: Partial<Issue>): Promise<Issue> {
    try {
      const response = await apiClient.post('/issues', issueData);
      return response.data.issue;
    } catch (error) {
      console.error('Create issue error:', error);
      throw error;
    }
  }

  async updateIssue(issueId: string, updateData: Partial<Issue>): Promise<Issue> {
    try {
      const response = await apiClient.put(`/issues/${issueId}`, updateData);
      return response.data.issue;
    } catch (error) {
      console.error('Update issue error:', error);
      throw error;
    }
  }

  async assignIssue(issueId: string, fieldWorkerId: string): Promise<Issue> {
    try {
      const response = await apiClient.post(`/issues/${issueId}/assign`, {
        fieldWorkerId,
      });
      return response.data.issue;
    } catch (error) {
      console.error('Assign issue error:', error);
      throw error;
    }
  }

  async completeIssue(issueId: string, completionData: {
    completionImages: string[];
    completionNotes: string;
  }): Promise<Issue> {
    try {
      const response = await apiClient.post(`/issues/${issueId}/complete`, completionData);
      return response.data.issue;
    } catch (error) {
      console.error('Complete issue error:', error);
      throw error;
    }
  }

  // Department Management
  async getDepartments(): Promise<Department[]> {
    try {
      const response = await apiClient.get('/departments');
      return response.data.departments || [];
    } catch (error) {
      console.error('Get departments error:', error);
      return this.getMockDepartments();
    }
  }

  async createDepartment(departmentData: Partial<Department>): Promise<Department> {
    try {
      const response = await apiClient.post('/departments', departmentData);
      return response.data.department;
    } catch (error) {
      console.error('Create department error:', error);
      throw error;
    }
  }

  async updateDepartment(departmentId: string, updateData: Partial<Department>): Promise<Department> {
    try {
      const response = await apiClient.put(`/departments/${departmentId}`, updateData);
      return response.data.department;
    } catch (error) {
      console.error('Update department error:', error);
      throw error;
    }
  }

  // Field Workers Management
  async getFieldWorkers(department?: string): Promise<FieldWorker[]> {
    try {
      const response = await apiClient.get('/field-workers', {
        params: department ? { department } : {},
      });
      return response.data.fieldWorkers || [];
    } catch (error) {
      console.error('Get field workers error:', error);
      return this.getMockFieldWorkers(department);
    }
  }

  async createFieldWorker(workerData: Partial<FieldWorker>): Promise<FieldWorker> {
    try {
      const response = await apiClient.post('/field-workers', workerData);
      return response.data.fieldWorker;
    } catch (error) {
      console.error('Create field worker error:', error);
      throw error;
    }
  }

  async updateFieldWorker(workerId: string, updateData: Partial<FieldWorker>): Promise<FieldWorker> {
    try {
      const response = await apiClient.put(`/field-workers/${workerId}`, updateData);
      return response.data.fieldWorker;
    } catch (error) {
      console.error('Update field worker error:', error);
      throw error;
    }
  }

  // Analytics
  async getAnalytics(filters?: {
    department?: string;
    dateRange?: { start: string; end: string };
  }) {
    try {
      const response = await apiClient.get('/analytics', { params: filters });
      return response.data;
    } catch (error) {
      console.error('Get analytics error:', error);
      return this.getMockAnalytics();
    }
  }

  // Image Upload
  async uploadImage(imageUri: string, type: 'issue' | 'completion'): Promise<string> {
    try {
      const formData = new FormData();
      formData.append('image', {
        uri: imageUri,
        type: 'image/jpeg',
        name: `${type}_${Date.now()}.jpg`,
      } as any);

      const response = await apiClient.post('/upload/image', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      return response.data.imageUrl;
    } catch (error) {
      console.error('Upload image error:', error);
      throw error;
    }
  }

  // Mock data methods (fallback when backend is not available)
  private getMockIssues(filters?: any): Issue[] {
    const mockIssues: Issue[] = [
      {
        _id: '1',
        title: 'Water Pipeline Burst - Main Road',
        description: 'Major water pipeline burst on Main Road causing severe flooding and complete water shortage in the area. Immediate attention required as it affects 200+ households.',
        category: 'Infrastructure Emergency',
        department: 'water',
        location: {
          address: 'Main Road, Near City Center, Ranchi - 834001',
          coordinates: { latitude: 23.3441, longitude: 85.3096 },
        },
        status: 'pending',
        priority: 'high',
        reportedBy: { 
          name: 'Rajesh Kumar', 
          phone: '+91-9876543210',
          email: 'rajesh.kumar@gmail.com'
        },
        images: ['https://via.placeholder.com/300x200/2196F3/white?text=Pipeline+Burst'],
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      },
      {
        _id: '2',
        title: 'Drainage Overflow - Market Area',
        description: 'Severe drainage blockage causing waterlogging in the main market area. Sewage water is overflowing on the road creating health hazards.',
        category: 'Sanitation Critical',
        department: 'drainage',
        location: {
          address: 'Main Market, Commercial Complex, Ranchi - 834002',
          coordinates: { latitude: 23.3500, longitude: 85.3200 },
        },
        status: 'assigned',
        priority: 'high',
        reportedBy: { 
          name: 'Market Association', 
          phone: '+91-9876543211',
          email: 'market.association@ranchi.com'
        },
        assignedTo: 'Ramesh Kumar',
        fieldWorkerId: '1',
        images: ['https://via.placeholder.com/300x200/4CAF50/white?text=Drainage+Issue'],
        createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
      },
      {
        _id: '3',
        title: 'Street Light Malfunction - Park Colony',
        description: 'Multiple street lights in Park Colony are non-functional for the past 3 days, causing safety concerns for residents.',
        category: 'Public Safety',
        department: 'electrical',
        location: {
          address: 'Park Colony, Residential Area, Ranchi - 834003',
          coordinates: { latitude: 23.3600, longitude: 85.3300 },
        },
        status: 'in_progress',
        priority: 'medium',
        reportedBy: { 
          name: 'Park Colony Residents', 
          phone: '+91-9876543212',
          email: 'parkcolony.welfare@gmail.com'
        },
        assignedTo: 'Suresh Singh',
        fieldWorkerId: '2',
        images: ['https://via.placeholder.com/300x200/FF9800/white?text=Street+Light'],
        createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
      },
      {
        _id: '4',
        title: 'Road Pothole Repair - Highway Junction',
        description: 'Large pothole on Highway Junction causing traffic congestion and vehicle damage.',
        category: 'Infrastructure',
        department: 'road',
        location: {
          address: 'Highway Junction, NH-33, Ranchi - 834004',
          coordinates: { latitude: 23.3700, longitude: 85.3400 },
        },
        status: 'resolved',
        priority: 'medium',
        reportedBy: { 
          name: 'Traffic Police', 
          phone: '+91-9876543213',
          email: 'traffic.ranchi@gov.in'
        },
        assignedTo: 'Priya Sharma',
        fieldWorkerId: '3',
        images: ['https://via.placeholder.com/300x200/F44336/white?text=Road+Repair'],
        completionImages: ['https://via.placeholder.com/300x200/4CAF50/white?text=Completed'],
        completionNotes: 'Pothole filled with premium bitumen mix. Road marking completed.',
        createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        resolvedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      },
    ];

    // Apply filters
    let filteredIssues = mockIssues;
    
    if (filters?.department) {
      filteredIssues = filteredIssues.filter(issue => issue.department === filters.department);
    }
    if (filters?.status) {
      filteredIssues = filteredIssues.filter(issue => issue.status === filters.status);
    }
    if (filters?.priority) {
      filteredIssues = filteredIssues.filter(issue => issue.priority === filters.priority);
    }
    
    return filteredIssues;
  }

  private getMockDepartments(): Department[] {
    return [
      {
        _id: '1',
        name: 'Water Department',
        type: 'water',
        adminId: '1',
        adminName: 'Rajesh Kumar',
        adminEmail: 'rajesh.water@ranchi.gov.in',
        fieldWorkers: ['1', '2'],
        municipality: 'Ranchi Municipality',
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        _id: '2',
        name: 'Drainage Department',
        type: 'drainage',
        adminId: '2',
        adminName: 'Priya Singh',
        adminEmail: 'priya.drainage@ranchi.gov.in',
        fieldWorkers: ['3', '4'],
        municipality: 'Ranchi Municipality',
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
  }

  private getMockFieldWorkers(department?: string): FieldWorker[] {
    const allWorkers: FieldWorker[] = [
      {
        _id: '1',
        name: 'Ramesh Kumar',
        email: 'ramesh@ranchi.gov.in',
        phone: '9876543210',
        department: 'water',
        municipality: 'Ranchi Municipality',
        assignedIssues: ['1'],
        completedIssues: ['5', '6'],
        rating: 4.5,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        _id: '2',
        name: 'Suresh Singh',
        email: 'suresh@ranchi.gov.in',
        phone: '9876543211',
        department: 'water',
        municipality: 'Ranchi Municipality',
        assignedIssues: [],
        completedIssues: ['7', '8'],
        rating: 4.2,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    return department ? allWorkers.filter(w => w.department === department) : allWorkers;
  }

  private getMockAnalytics() {
    return {
      totalIssues: 225,
      resolvedIssues: 163,
      pendingIssues: 42,
      inProgressIssues: 20,
      departmentStats: {
        water: { total: 45, resolved: 32, pending: 13 },
        drainage: { total: 38, resolved: 25, pending: 13 },
        electrical: { total: 52, resolved: 40, pending: 12 },
        road: { total: 67, resolved: 48, pending: 19 },
        others: { total: 23, resolved: 18, pending: 5 },
      },
      monthlyTrend: [45, 52, 38, 67, 59, 43],
      resolutionTime: {
        average: 2.3,
        distribution: {
          'less_than_24h': 35,
          '1_to_3_days': 28,
          '3_to_7_days': 22,
          'more_than_7_days': 15,
        },
      },
    };
  }
}

// Export singleton instance
export const apiService = new APIService();
export default apiService;