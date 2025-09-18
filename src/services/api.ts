import axios, { AxiosError, AxiosRequestConfig, AxiosResponse } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// API Configuration for Government of Jharkhand Municipal Services
// In development on Android emulator, localhost is not accessible directly.
// Use 10.0.2.2 for Android emulator, fallback to localhost/127.0.0.1, and support port fallback 5001.
const DEFAULT_DEV_BASE_URL = Platform.OS === 'android'
  ? 'http://10.0.2.2:5000/api'
  : 'http://localhost:5000/api';

let API_BASE_URL = __DEV__
  ? DEFAULT_DEV_BASE_URL
  : 'https://jharkhand-municipality-api.gov.in/api';

console.log('🏛️ Government of Jharkhand - Municipal Services API');
console.log('📱 Environment:', __DEV__ ? 'Development' : 'Production');
console.log('🌐 Initial API Base URL:', API_BASE_URL);

// Create axios instance with government-grade configuration
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000, // Increased timeout for government servers
  headers: {
    'Content-Type': 'application/json',
    'User-Agent': 'Jharkhand-Municipality-App/1.0.0',
    'X-API-Source': 'Government-Mobile-App',
  },
});

// Request interceptor for debugging and authentication
apiClient.interceptors.request.use(
  (config) => {
    const timestamp = new Date().toISOString();
    console.log(`📤 [${timestamp}] API Request: ${config.method?.toUpperCase()} ${config.url}`);
    // Add request ID for tracking
    (config.headers as any)['X-Request-ID'] = `gov-jh-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    return config;
  },
  (error) => {
    console.error('📤 Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for debugging and error handling
// On Network Error in development, try alternative base URLs and retry once
const DEV_CANDIDATE_BASE_URLS = [
  'http://10.0.2.2:5000/api',
  'http://localhost:5000/api',
  'http://127.0.0.1:5000/api',
  'http://10.0.2.2:5001/api',
  'http://localhost:5001/api',
  'http://127.0.0.1:5001/api',
];

apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    const timestamp = new Date().toISOString();
    console.log(`📥 [${timestamp}] API Response: ${response.status} ${response.config.url}`);
    if (response.status === 200) {
      // Successful call
    }
    return response;
  },
  async (error: AxiosError) => {
    const timestamp = new Date().toISOString();
    const status = (error.response as any)?.status;
    console.error(`📥 [${timestamp}] Response Error:`, status, (error.response as any)?.data || error.message);

    const config = error.config as (AxiosRequestConfig & { _baseRetryTried?: boolean });

    // Only in dev, on network error (no response), and if not already retried
    if (__DEV__ && !error.response && config && !config._baseRetryTried) {
      config._baseRetryTried = true;
      // Try candidates other than the current baseURL
      for (const candidate of DEV_CANDIDATE_BASE_URLS) {
        if (candidate === apiClient.defaults.baseURL) continue;
        try {
          console.log(`🔎 Trying alternative API base URL: ${candidate}`);
          const retryResponse = await apiClient.request({
            ...config,
            baseURL: candidate,
          } as AxiosRequestConfig);
          // If success, update global baseURL and return
          apiClient.defaults.baseURL = candidate;
          API_BASE_URL = candidate;
          console.log(`✅ Connected. Using API Base URL: ${candidate}`);
          return retryResponse;
        } catch (e) {
          // Continue to next candidate
        }
      }
      console.log('🔄 Government backend temporarily unavailable, using offline data...');
      console.log('📞 For assistance, contact: 1800-XXX-XXXX');
    } else if (status && status >= 500) {
      console.log('🏛️ Government server maintenance in progress...');
      console.error('API Error:', status, error.message);
    }

    return Promise.reject(error);
  }
);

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

  // Professional Mock Data Methods
  private getMockIssues(filters?: any): Issue[] {
    const mockIssues: Issue[] = [
      {
        _id: '1',
        title: 'Water Pipeline Burst - Main Road Emergency',
        description: 'Critical water pipeline burst on Main Road causing severe flooding and complete water shortage affecting 200+ households. Immediate emergency response required. Water is gushing out at high pressure creating traffic disruption.',
        category: 'Infrastructure Emergency',
        department: 'water',
        location: {
          address: 'Main Road, Near City Center, Ranchi - 834001, Jharkhand',
          coordinates: { latitude: 23.3441, longitude: 85.3096 },
        },
        status: 'pending',
        priority: 'high',
        reportedBy: { 
          name: 'Rajesh Kumar Singh', 
          phone: '+91-9876543210',
          email: 'rajesh.kumar@gmail.com'
        },
        images: ['https://via.placeholder.com/400x300/2196F3/white?text=Water+Pipeline+Emergency'],
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      },
      {
        _id: '2',
        title: 'Drainage System Overflow - Market Complex',
        description: 'Severe drainage blockage causing waterlogging in the main market area. Sewage water is overflowing on the road creating serious health hazards and business disruption. Multiple shops affected.',
        category: 'Sanitation Critical',
        department: 'drainage',
        location: {
          address: 'Main Market Complex, Commercial Area, Ranchi - 834002, Jharkhand',
          coordinates: { latitude: 23.3500, longitude: 85.3200 },
        },
        status: 'assigned',
        priority: 'high',
        reportedBy: { 
          name: 'Market Traders Association', 
          phone: '+91-9876543211',
          email: 'market.association@ranchi.com'
        },
        assignedTo: 'Ramesh Kumar Sharma',
        fieldWorkerId: '1',
        images: ['https://via.placeholder.com/400x300/4CAF50/white?text=Drainage+Overflow+Issue'],
        createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
      },
      {
        _id: '3',
        title: 'Street Light System Failure - Park Colony',
        description: 'Multiple street lights (Pole #45, #46, #47, #48) in Park Colony residential area are non-functional for the past 3 days, causing serious safety concerns for residents, especially women and children during evening hours.',
        category: 'Public Safety Infrastructure',
        department: 'electrical',
        location: {
          address: 'Park Colony, Residential Area, Sector-2, Ranchi - 834003, Jharkhand',
          coordinates: { latitude: 23.3600, longitude: 85.3300 },
        },
        status: 'in_progress',
        priority: 'medium',
        reportedBy: { 
          name: 'Park Colony Residents Welfare Association', 
          phone: '+91-9876543212',
          email: 'parkcolony.welfare@gmail.com'
        },
        assignedTo: 'Suresh Singh Munda',
        fieldWorkerId: '2',
        images: ['https://via.placeholder.com/400x300/FF9800/white?text=Street+Light+Maintenance'],
        createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
      },
      {
        _id: '4',
        title: 'Road Pothole Repair - Highway Junction',
        description: 'Large pothole (approximately 3x2 feet) on Highway Junction NH-33 causing severe traffic congestion and vehicle damage. Multiple complaints received from commuters and transport associations.',
        category: 'Road Infrastructure',
        department: 'road',
        location: {
          address: 'Highway Junction, NH-33, Near Toll Plaza, Ranchi - 834004, Jharkhand',
          coordinates: { latitude: 23.3700, longitude: 85.3400 },
        },
        status: 'resolved',
        priority: 'medium',
        reportedBy: { 
          name: 'Ranchi Traffic Police Department', 
          phone: '+91-9876543213',
          email: 'traffic.ranchi@gov.in'
        },
        assignedTo: 'Priya Sharma',
        fieldWorkerId: '3',
        images: ['https://via.placeholder.com/400x300/F44336/white?text=Road+Pothole+Before'],
        completionImages: ['https://via.placeholder.com/400x300/4CAF50/white?text=Road+Repair+Completed'],
        completionNotes: 'Pothole successfully filled with premium bitumen mix. Road marking completed with reflective paint. Quality inspection passed. Traffic flow restored to normal.',
        createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        resolvedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      },
      {
        _id: '5',
        title: 'Water Supply Disruption - Civil Lines Government Quarter',
        description: 'Complete water supply disruption in Civil Lines government quarters for the past 12 hours. Over 150 government employee families are facing severe water shortage. Backup tanker supply urgently needed.',
        category: 'Public Utility Emergency',
        department: 'water',
        location: {
          address: 'Civil Lines, Government Officers Quarter, Block-A to D, Ranchi - 834001, Jharkhand',
          coordinates: { latitude: 23.3800, longitude: 85.3500 },
        },
        status: 'assigned',
        priority: 'high',
        reportedBy: { 
          name: 'Civil Lines Resident Officers Association', 
          phone: '+91-9876543214',
          email: 'civillines.officers@gov.in'
        },
        assignedTo: 'Vikash Gupta',
        fieldWorkerId: '4',
        images: ['https://via.placeholder.com/400x300/2196F3/white?text=Water+Supply+Issue'],
        createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
      },
      {
        _id: '6',
        title: 'Waste Management Crisis - Shastri Nagar',
        description: 'Garbage collection has been delayed for 3 consecutive days in Shastri Nagar residential area, causing serious hygiene issues, bad odor, and attracting stray animals. Residents are facing health concerns.',
        category: 'Waste Management & Sanitation',
        department: 'others',
        location: {
          address: 'Shastri Nagar, Residential Block-A to C, Ranchi - 834005, Jharkhand',
          coordinates: { latitude: 23.3900, longitude: 85.3600 },
        },
        status: 'pending',
        priority: 'medium',
        reportedBy: { 
          name: 'Shastri Nagar Residents Society', 
          phone: '+91-9876543215',
          email: 'shastrinagar.society@yahoo.com'
        },
        images: ['https://via.placeholder.com/400x300/9C27B0/white?text=Waste+Management+Issue'],
        createdAt: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
      },
    ];

    // Apply comprehensive filters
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
    if (filters?.assignedTo) {
      filteredIssues = filteredIssues.filter(issue => issue.fieldWorkerId === filters.assignedTo);
    }
    
    return filteredIssues;
  }

  private getMockDepartments(): Department[] {
    return [
      {
        _id: '1',
        name: 'Water Supply & Distribution Department',
        type: 'water',
        adminId: '1',
        adminName: 'Dr. Rajesh Kumar Singh',
        adminEmail: 'rajesh.water@ranchi.gov.in',
        fieldWorkers: ['1', '4'],
        municipality: 'Ranchi Municipal Corporation',
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        _id: '2',
        name: 'Drainage & Sewerage Department',
        type: 'drainage',
        adminId: '2',
        adminName: 'Mrs. Priya Singh Munda',
        adminEmail: 'priya.drainage@ranchi.gov.in',
        fieldWorkers: ['1'],
        municipality: 'Ranchi Municipal Corporation',
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        _id: '3',
        name: 'Electrical & Street Lighting Department',
        type: 'electrical',
        adminId: '3',
        adminName: 'Er. Amit Kumar Sharma',
        adminEmail: 'amit.electrical@ranchi.gov.in',
        fieldWorkers: ['2'],
        municipality: 'Ranchi Municipal Corporation',
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        _id: '4',
        name: 'Road & Infrastructure Department',
        type: 'road',
        adminId: '4',
        adminName: 'Mr. Suresh Oraon',
        adminEmail: 'suresh.roads@ranchi.gov.in',
        fieldWorkers: ['3'],
        municipality: 'Ranchi Municipal Corporation',
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        _id: '5',
        name: 'General Services & Others',
        type: 'others',
        adminId: '5',
        adminName: 'Ms. Sunita Devi',
        adminEmail: 'sunita.general@ranchi.gov.in',
        fieldWorkers: [],
        municipality: 'Ranchi Municipal Corporation',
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
        name: 'Ramesh Kumar Sharma',
        email: 'ramesh.sharma@ranchi.gov.in',
        phone: '+91-9876543210',
        department: 'drainage',
        municipality: 'Ranchi Municipal Corporation',
        assignedIssues: ['2'],
        completedIssues: ['5', '6', '7', '8'],
        rating: 4.5,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        _id: '2',
        name: 'Suresh Singh Munda',
        email: 'suresh.munda@ranchi.gov.in',
        phone: '+91-9876543211',
        department: 'electrical',
        municipality: 'Ranchi Municipal Corporation',
        assignedIssues: ['3'],
        completedIssues: ['9', '10', '11'],
        rating: 4.2,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        _id: '3',
        name: 'Priya Sharma',
        email: 'priya.sharma@ranchi.gov.in',
        phone: '+91-9876543212',
        department: 'road',
        municipality: 'Ranchi Municipal Corporation',
        assignedIssues: [],
        completedIssues: ['4', '12', '13'],
        rating: 4.7,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        _id: '4',
        name: 'Vikash Gupta',
        email: 'vikash.gupta@ranchi.gov.in',
        phone: '+91-9876543213',
        department: 'water',
        municipality: 'Ranchi Municipal Corporation',
        assignedIssues: ['5'],
        completedIssues: ['14', '15'],
        rating: 4.0,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    return department ? allWorkers.filter(w => w.department === department) : allWorkers;
  }

  private getMockAnalytics() {
    return {
      totalIssues: 285,
      resolvedIssues: 198,
      pendingIssues: 52,
      inProgressIssues: 25,
      assignedIssues: 10,
      resolutionRate: 69.5,
      departmentStats: {
        water: { total: 68, resolved: 45, pending: 15, inProgress: 6, assigned: 2 },
        drainage: { total: 52, resolved: 38, pending: 8, inProgress: 4, assigned: 2 },
        electrical: { total: 74, resolved: 58, pending: 12, inProgress: 3, assigned: 1 },
        road: { total: 63, resolved: 42, pending: 12, inProgress: 7, assigned: 2 },
        others: { total: 28, resolved: 15, pending: 5, inProgress: 5, assigned: 3 },
      },
      monthlyTrend: [
        { month: 'Jan', count: 45 },
        { month: 'Feb', count: 52 },
        { month: 'Mar', count: 38 },
        { month: 'Apr', count: 67 },
        { month: 'May', count: 59 },
        { month: 'Jun', count: 43 },
      ],
      resolutionTime: {
        average: 2.8,
        distribution: {
          'less_than_24h': 42,
          '1_to_3_days': 35,
          '3_to_7_days': 28,
          'more_than_7_days': 18,
        },
      },
      fieldWorkerStats: [
        { name: 'Ramesh Kumar', department: 'drainage', totalAssigned: 15, resolved: 12, completionRate: 80.0, rating: 4.5 },
        { name: 'Suresh Singh', department: 'electrical', totalAssigned: 18, resolved: 16, completionRate: 88.9, rating: 4.2 },
        { name: 'Priya Sharma', department: 'road', totalAssigned: 12, resolved: 11, completionRate: 91.7, rating: 4.7 },
        { name: 'Vikash Gupta', department: 'water', totalAssigned: 14, resolved: 10, completionRate: 71.4, rating: 4.0 },
      ],
    };
  }
}

// Export singleton instance
export const apiService = new APIService();
export default apiService;
