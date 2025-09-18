import AsyncStorage from '@react-native-async-storage/async-storage';

// Simple UUID generator
const generateUUID = (): string => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

// Types
export type UserRole = 'municipality_admin' | 'department_admin' | 'field_worker';
export type Department = 'water' | 'drainage' | 'electrical' | 'road' | 'others';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department?: Department;
  municipality: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Issue {
  id: string;
  title: string;
  description: string;
  category: string;
  department: Department;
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
  createdAt: Date;
  updatedAt: Date;
  resolvedAt?: Date;
}

export interface DepartmentData {
  id: string;
  name: string;
  type: Department;
  adminId: string;
  adminName: string;
  adminEmail: string;
  fieldWorkers: string[];
  municipality: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface FieldWorker {
  id: string;
  name: string;
  email: string;
  phone: string;
  department: Department;
  municipality: string;
  assignedIssues: string[];
  completedIssues: string[];
  rating: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

class FirebaseService {
  // Authentication
  async login(email: string, password: string, role: string, department?: string) {
    try {
      // For demo purposes, we'll use mock authentication
      // In production, you would implement proper Firebase Auth
      console.log('🔄 Firebase Authentication - Demo Mode');
      
      const mockUser: User = {
        id: this.getMockUserId(role, department),
        name: this.getMockUserName(role, department),
        email: email,
        role: role as UserRole,
        department: role !== 'municipality_admin' ? (department as Department) : undefined,
        municipality: 'Ranchi Municipal Corporation',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      
      // Store user data
      await AsyncStorage.setItem('user', JSON.stringify(mockUser));
      await AsyncStorage.setItem('authToken', 'firebase-token-' + Date.now());
      
      console.log('✅ Firebase login successful for role:', role);
      return { success: true, user: mockUser };
    } catch (error) {
      console.error('Firebase login error:', error);
      return { success: false, error: 'Login failed' };
    }
  }

  private getMockUserId(role: string, department?: string): string {
    switch (role) {
      case 'municipality_admin':
        return 'municipality-admin-1';
      case 'department_admin':
        return `${department}-admin-1`;
      case 'field_worker':
        return `${department}-worker-1`;
      default:
        return 'demo-user-1';
    }
  }

  private getMockUserName(role: string, department?: string): string {
    switch (role) {
      case 'municipality_admin':
        return 'Municipality Admin';
      case 'department_admin':
        return `${department?.charAt(0).toUpperCase()}${department?.slice(1)} Department Admin`;
      case 'field_worker':
        return `${department?.charAt(0).toUpperCase()}${department?.slice(1)} Field Worker`;
      default:
        return 'Demo User';
    }
  }

  async logout() {
    try {
      await AsyncStorage.removeItem('user');
      await AsyncStorage.removeItem('authToken');
      console.log('✅ Firebase logout successful');
    } catch (error) {
      console.error('Firebase logout error:', error);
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

  // Issues Management
  async getIssues(filters?: {
    department?: string;
    status?: string;
    priority?: string;
    assignedTo?: string;
  }): Promise<Issue[]> {
    try {
      // For demo, return mock data with filtering
      let issues = this.getMockIssues();
      
      console.log('🔍 FirebaseService - Total mock issues:', issues.length);
      console.log('🔍 FirebaseService - Filters:', filters);
      
      // Apply filters
      if (filters) {
        if (filters.department) {
          console.log('🔍 Filtering by department:', filters.department);
          issues = issues.filter(issue => issue.department === filters.department);
          console.log('🔍 After department filter:', issues.length);
        }
        if (filters.status) {
          console.log('🔍 Filtering by status:', filters.status);
          issues = issues.filter(issue => issue.status === filters.status);
          console.log('🔍 After status filter:', issues.length);
        }
        if (filters.priority) {
          issues = issues.filter(issue => issue.priority === filters.priority);
        }
        if (filters.assignedTo) {
          issues = issues.filter(issue => 
            issue.assignedTo === filters.assignedTo || 
            issue.fieldWorkerId === filters.assignedTo
          );
        }
      }
      
      console.log('🔍 FirebaseService - Final filtered issues:', issues.length);
      return issues;
    } catch (error) {
      console.error('Get issues error:', error);
      return this.getMockIssues();
    }
  }

  async createIssue(issueData: Partial<Issue>): Promise<Issue> {
    try {
      const newIssue: Issue = {
        id: generateUUID(),
        title: issueData.title || '',
        description: issueData.description || '',
        category: issueData.category || '',
        department: issueData.department || 'others',
        location: issueData.location || {
          address: '',
          coordinates: { latitude: 0, longitude: 0 }
        },
        status: 'pending',
        priority: issueData.priority || 'medium',
        reportedBy: issueData.reportedBy || { name: '', phone: '' },
        images: issueData.images || [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // In production, add to Firestore
      // await addDoc(collection(db, 'issues'), newIssue);
      
      return newIssue;
    } catch (error) {
      console.error('Create issue error:', error);
      throw error;
    }
  }

  async updateIssue(issueId: string, updateData: Partial<Issue>): Promise<Issue> {
    try {
      // In production, update Firestore document
      // const issueRef = doc(db, 'issues', issueId);
      // await updateDoc(issueRef, { ...updateData, updatedAt: new Date() });
      
      // For demo, return mock updated issue
      const mockIssue = this.getMockIssues().find(issue => issue.id === issueId);
      if (mockIssue) {
        return { ...mockIssue, ...updateData, updatedAt: new Date() };
      }
      throw new Error('Issue not found');
    } catch (error) {
      console.error('Update issue error:', error);
      throw error;
    }
  }

  async assignIssue(issueId: string, fieldWorkerId: string): Promise<Issue> {
    try {
      const updateData = {
        fieldWorkerId,
        status: 'assigned' as const,
        updatedAt: new Date(),
      };
      
      return await this.updateIssue(issueId, updateData);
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
      const updateData = {
        ...completionData,
        status: 'resolved' as const,
        resolvedAt: new Date(),
        updatedAt: new Date(),
      };
      
      return await this.updateIssue(issueId, updateData);
    } catch (error) {
      console.error('Complete issue error:', error);
      throw error;
    }
  }

  // Department Management
  async getDepartments(): Promise<DepartmentData[]> {
    try {
      return this.getMockDepartments();
    } catch (error) {
      console.error('Get departments error:', error);
      return this.getMockDepartments();
    }
  }

  // Field Workers Management
  async getFieldWorkers(department?: string): Promise<FieldWorker[]> {
    try {
      return this.getMockFieldWorkers(department);
    } catch (error) {
      console.error('Get field workers error:', error);
      return this.getMockFieldWorkers(department);
    }
  }

  async createFieldWorker(fieldWorkerData: any): Promise<FieldWorker> {
    try {
      const newWorker: FieldWorker = {
        id: generateUUID(),
        name: fieldWorkerData.name,
        email: fieldWorkerData.email,
        phone: fieldWorkerData.phone,
        department: fieldWorkerData.department,
        municipality: 'Ranchi Municipal Corporation',
        assignedIssues: [],
        completedIssues: [],
        rating: 0,
        isActive: fieldWorkerData.isActive !== false,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // In production, add to Firestore
      // await addDoc(collection(db, 'fieldWorkers'), newWorker);
      
      return newWorker;
    } catch (error) {
      console.error('Create field worker error:', error);
      throw error;
    }
  }

  async updateFieldWorker(id: string, updates: any): Promise<FieldWorker> {
    try {
      // In production, update Firestore document
      // const workerRef = doc(db, 'fieldWorkers', id);
      // await updateDoc(workerRef, { ...updates, updatedAt: new Date() });
      
      // For demo, return mock updated worker
      const mockWorker = this.getMockFieldWorkers().find(worker => worker.id === id);
      if (mockWorker) {
        return { ...mockWorker, ...updates, updatedAt: new Date() };
      }
      throw new Error('Field worker not found');
    } catch (error) {
      console.error('Update field worker error:', error);
      throw error;
    }
  }

  // Image Upload
  async uploadImage(imageUri: string, type: 'issue' | 'completion'): Promise<string> {
    try {
      // For demo, return a placeholder URL
      // In production, upload to Firebase Storage
      const fileName = `${type}_${Date.now()}.jpg`;
      return `https://via.placeholder.com/400x300/4CAF50/white?text=${type}_image`;
    } catch (error) {
      console.error('Upload image error:', error);
      throw error;
    }
  }

  // Analytics
  async getAnalytics(filters?: {
    department?: string;
    dateRange?: { start: string; end: string };
  }) {
    try {
      return this.getMockAnalytics();
    } catch (error) {
      console.error('Get analytics error:', error);
      return this.getMockAnalytics();
    }
  }

  // Mock Data Methods
  private getMockIssues(): Issue[] {
    return [
      // Water Department Issues (4 assigned tasks)
      {
        id: "water-issue-1",
        title: "Water Pipeline Burst on Main Road",
        description: "Major water pipeline has burst causing flooding on the main road. Immediate attention required.",
        category: "infrastructure",
        priority: "high",
        status: "assigned",
        department: "water",
        assignedTo: "Water Field Worker",
        fieldWorkerId: "water-worker-1",
        location: {
          address: "Main Road, Sector 1, Ranchi",
          coordinates: { latitude: 23.3441, longitude: 85.3096 },
        },
        reportedBy: {
          name: "Rajesh Kumar",
          phone: "+91-9876543210",
          email: "rajesh@example.com",
        },
        images: [],
        createdAt: new Date("2024-01-15T10:30:00Z"),
        updatedAt: new Date("2024-01-15T10:30:00Z"),
      },
      {
        id: "water-issue-2",
        title: "Water Supply Disruption in Residential Area",
        description: "No water supply for the past 2 days in the residential complex.",
        category: "supply",
        priority: "medium",
        status: "assigned",
        department: "water",
        assignedTo: "Water Field Worker",
        fieldWorkerId: "water-worker-1",
        location: {
          address: "Residential Complex, Sector 2, Ranchi",
          coordinates: { latitude: 23.3500, longitude: 85.3200 },
        },
        reportedBy: {
          name: "Residential Society",
          phone: "+91-9876543211",
          email: "society@example.com",
        },
        images: [],
        createdAt: new Date("2024-01-16T08:00:00Z"),
        updatedAt: new Date("2024-01-16T08:00:00Z"),
      },
      {
        id: "drainage-issue-1",
        title: "Severe Drainage Blockage in Market Area",
        description: "Severe drainage blockage causing waterlogging in the main market area. Sewage water is overflowing creating health hazards.",
        category: "Sanitation Critical",
        priority: "high",
        status: "assigned",
        department: "drainage",
        assignedTo: "Ramesh Kumar Sharma",
        fieldWorkerId: "drainage-worker-1",
        location: {
          address: "Main Market Complex, Commercial Area, Ranchi - 834002, Jharkhand",
          coordinates: { latitude: 23.3500, longitude: 85.3200 },
        },
        reportedBy: { 
          name: "Market Traders Association", 
          phone: "+91-9876543211",
          email: "market.association@ranchi.com"
        },
        images: [],
        createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
      },
      {
        id: '3',
        title: 'Street Light System Failure - Park Colony',
        description: 'Multiple street lights in Park Colony residential area are non-functional, causing safety concerns for residents.',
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
        assignedTo: 'Electrical Field Worker',
        fieldWorkerId: 'electrical-worker-1',
        images: ['https://via.placeholder.com/400x300/FF9800/white?text=Street+Light+Maintenance'],
        createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 30 * 60 * 1000),
      },
      {
        id: '4',
        title: 'Road Pothole Repair - Highway Junction',
        description: 'Large pothole on Highway Junction NH-33 causing traffic congestion and vehicle damage.',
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
        assignedTo: 'Road Field Worker',
        fieldWorkerId: 'road-worker-1',
        images: ['https://via.placeholder.com/400x300/F44336/white?text=Road+Pothole+Before'],
        completionImages: ['https://via.placeholder.com/400x300/4CAF50/white?text=Road+Repair+Completed'],
        completionNotes: 'Pothole successfully filled with premium bitumen mix. Road marking completed.',
        createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
        resolvedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
      },
      // Additional Water Department Tasks
      {
        id: "water-issue-3",
        title: "Water Meter Installation Request",
        description: "New water connection required for residential building with meter installation.",
        category: "installation",
        priority: "medium",
        status: "assigned",
        department: "water",
        assignedTo: "Water Field Worker",
        fieldWorkerId: "water-worker-1",
        location: {
          address: "New Housing Complex, Sector 3, Ranchi",
          coordinates: { latitude: 23.3600, longitude: 85.3100 },
        },
        reportedBy: {
          name: "Building Owner",
          phone: "+91-9876543214",
          email: "owner@example.com",
        },
        images: [],
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
      },
      {
        id: "water-issue-4",
        title: "Water Quality Complaint",
        description: "Residents complaining about muddy water supply in the area.",
        category: "quality",
        priority: "high",
        status: "assigned",
        department: "water",
        assignedTo: "Water Field Worker",
        fieldWorkerId: "water-worker-1",
        location: {
          address: "Old City Area, Ranchi",
          coordinates: { latitude: 23.3400, longitude: 85.3000 },
        },
        reportedBy: {
          name: "Local Residents",
          phone: "+91-9876543215",
          email: "residents@example.com",
        },
        images: [],
        createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
      },
      // Drainage Department Tasks
      {
        id: "drainage-issue-2",
        title: "Manhole Cover Missing",
        description: "Manhole cover is missing creating safety hazard for pedestrians and vehicles.",
        category: "safety",
        priority: "high",
        status: "assigned",
        department: "drainage",
        assignedTo: "Drainage Field Worker",
        fieldWorkerId: "drainage-worker-1",
        location: {
          address: "Main Street, Commercial Area, Ranchi",
          coordinates: { latitude: 23.3550, longitude: 85.3250 },
        },
        reportedBy: {
          name: "Shop Owners Association",
          phone: "+91-9876543216",
          email: "shopowners@example.com",
        },
        images: [],
        createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
      },
      // Electrical Department Tasks
      {
        id: "electrical-issue-2",
        title: "Street Light Pole Damaged",
        description: "Street light pole damaged due to vehicle collision, needs replacement.",
        category: "infrastructure",
        priority: "medium",
        status: "assigned",
        department: "electrical",
        assignedTo: "Electrical Field Worker",
        fieldWorkerId: "electrical-worker-1",
        location: {
          address: "Ring Road Junction, Ranchi",
          coordinates: { latitude: 23.3650, longitude: 85.3350 },
        },
        reportedBy: {
          name: "Traffic Police",
          phone: "+91-9876543217",
          email: "traffic@ranchi.gov.in",
        },
        images: [],
        createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 4 * 60 * 60 * 1000),
      },
      // Road Department Tasks
      {
        id: "road-issue-2",
        title: "Road Marking Required",
        description: "Zebra crossing and lane markings faded and need repainting.",
        category: "maintenance",
        priority: "medium",
        status: "assigned",
        department: "road",
        assignedTo: "Road Field Worker",
        fieldWorkerId: "road-worker-1",
        location: {
          address: "School Zone, Education District, Ranchi",
          coordinates: { latitude: 23.3750, longitude: 85.3450 },
        },
        reportedBy: {
          name: "School Principal",
          phone: "+91-9876543218",
          email: "principal@school.edu",
        },
        images: [],
        createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 5 * 60 * 60 * 1000),
      },
      // Some completed tasks for history
      {
        id: "completed-task-1",
        title: "Water Leak Fixed - Residential Area",
        description: "Fixed water leak in residential area, replaced damaged pipe section.",
        category: "maintenance",
        priority: "medium",
        status: "completed_by_worker" as any,
        department: "water",
        assignedTo: "Water Field Worker",
        fieldWorkerId: "water-worker-1",
        location: {
          address: "Residential Area, Sector 1, Ranchi",
          coordinates: { latitude: 23.3400, longitude: 85.3050 },
        },
        reportedBy: {
          name: "Resident",
          phone: "+91-9876543220",
          email: "resident@example.com",
        },
        images: [],
        completionNotes: "Replaced 2-meter section of damaged pipe, tested water flow, no leaks detected.",
        materialsUsed: "PVC pipe (2m), pipe joints (2 units), sealant (1 tube)",
        createdAt: new Date(Date.now() - 48 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
      },
      {
        id: "completed-task-2",
        title: "Street Light Repair Completed",
        description: "Repaired non-functional street light, replaced bulb and checked wiring.",
        category: "maintenance",
        priority: "low",
        status: "approved_by_department" as any,
        department: "electrical",
        assignedTo: "Electrical Field Worker",
        fieldWorkerId: "electrical-worker-1",
        location: {
          address: "Park Street, Ranchi",
          coordinates: { latitude: 23.3450, longitude: 85.3150 },
        },
        reportedBy: {
          name: "Local Resident",
          phone: "+91-9876543221",
          email: "local@example.com",
        },
        images: [],
        completionNotes: "Replaced LED bulb, checked electrical connections, light working properly.",
        materialsUsed: "LED bulb (1 unit), electrical wire (2m)",
        createdAt: new Date(Date.now() - 72 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 48 * 60 * 60 * 1000),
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
    if (filters?.assignedTo) {
      filteredIssues = filteredIssues.filter(issue => issue.fieldWorkerId === filters.assignedTo);
    }
    
    return filteredIssues;
  }

  private getMockDepartments(): DepartmentData[] {
    return [
      {
        id: '1',
        name: 'Water Supply & Distribution Department',
        type: 'water',
        adminId: '1',
        adminName: 'Dr. Rajesh Kumar Singh',
        adminEmail: 'rajesh.water@ranchi.gov.in',
        fieldWorkers: ['1', '4'],
        municipality: 'Ranchi Municipal Corporation',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: '2',
        name: 'Drainage & Sewerage Department',
        type: 'drainage',
        adminId: '2',
        adminName: 'Mrs. Priya Singh Munda',
        adminEmail: 'priya.drainage@ranchi.gov.in',
        fieldWorkers: ['1'],
        municipality: 'Ranchi Municipal Corporation',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: '3',
        name: 'Electrical & Street Lighting Department',
        type: 'electrical',
        adminId: '3',
        adminName: 'Er. Amit Kumar Sharma',
        adminEmail: 'amit.electrical@ranchi.gov.in',
        fieldWorkers: ['2'],
        municipality: 'Ranchi Municipal Corporation',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: '4',
        name: 'Road & Infrastructure Department',
        type: 'road',
        adminId: '4',
        adminName: 'Mr. Suresh Oraon',
        adminEmail: 'suresh.roads@ranchi.gov.in',
        fieldWorkers: ['3'],
        municipality: 'Ranchi Municipal Corporation',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
  }

  private getMockFieldWorkers(department?: string): FieldWorker[] {
    const allWorkers: FieldWorker[] = [
      {
        id: '1',
        name: 'Ramesh Kumar Sharma',
        email: 'ramesh.sharma@ranchi.gov.in',
        phone: '+91-9876543210',
        department: 'drainage',
        municipality: 'Ranchi Municipal Corporation',
        assignedIssues: ['2'],
        completedIssues: ['5', '6', '7', '8'],
        rating: 4.5,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: '2',
        name: 'Suresh Singh Munda',
        email: 'suresh.munda@ranchi.gov.in',
        phone: '+91-9876543211',
        department: 'electrical',
        municipality: 'Ranchi Municipal Corporation',
        assignedIssues: ['3'],
        completedIssues: ['9', '10', '11'],
        rating: 4.2,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: '3',
        name: 'Priya Sharma',
        email: 'priya.sharma@ranchi.gov.in',
        phone: '+91-9876543212',
        department: 'road',
        municipality: 'Ranchi Municipal Corporation',
        assignedIssues: [],
        completedIssues: ['4', '12', '13'],
        rating: 4.7,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: '4',
        name: 'Vikash Gupta',
        email: 'vikash.gupta@ranchi.gov.in',
        phone: '+91-9876543213',
        department: 'water',
        municipality: 'Ranchi Municipal Corporation',
        assignedIssues: ['5'],
        completedIssues: ['14', '15'],
        rating: 4.0,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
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
export const firebaseService = new FirebaseService();
export default firebaseService;
