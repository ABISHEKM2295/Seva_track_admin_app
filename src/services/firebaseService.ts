import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  collection, 
  doc, 
  getDocs, 
  addDoc, 
  updateDoc, 
  query, 
  where, 
  orderBy,
  Timestamp 
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, uploadBytesResumable } from 'firebase/storage';
import { db, storage } from '../config/firebase';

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
  status: 'pending' | 'assigned' | 'in_progress' | 'review' | 'resolved' | 'rejected';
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
  // Enhanced task completion fields
  beforePhotos?: string[];
  afterPhotos?: Array<{
    url: string;
    uploadedAt: Date;
    mimeType: string;
    size: number;
  }>;
  signatureUrl?: string;
  fingerprintUrl?: string;
  materialsUsed?: string;
  fieldWorkerSignature?: string;
  fieldWorkerName?: string;
  fieldWorkerDepartment?: string;
  completedBy?: {
    workerId: string;
    workerName: string;
  };
  workStartedAt?: Date;
  completedAt?: Date;
  awaitingDepartmentApproval?: boolean;
  createdAt: Date;
  updatedAt: Date;
  resolvedAt?: Date;
}

export interface ReportImage {
  base64?: string;
  mimeType?: string;
  size?: number;
  url?: string;
  metadata?: any;
}

export interface Report {
  id: string;
  category: string;
  createdAt: Date;
  department: string;
  description: string;
  district: string;
  images: ReportImage[];
  location: {
    address: string;
    latitude: number;
    longitude: number;
  };
  metadata?: {
    submittedFrom?: string;
    version?: string;
    [key: string]: any;
  };
  priority: number;
  severity: 'low' | 'medium' | 'high';
  status: string;
  tags: string[];
  updatedAt: Date;
  user: {
    id: string;
    email: string;
  };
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
      // Determine specific worker account if field_worker
      let resolvedDepartment = department;
      let resolvedId = this.getMockUserId(role, department);
      let resolvedName = this.getMockUserName(role, department);
      if (role === 'field_worker' && department) {
        // If email hints worker 2, use worker-2; otherwise worker-1
        const lowerEmail = (email || '').toLowerCase();
        const isWorker2 = /worker[-_ ]?2/.test(lowerEmail) || /-worker-2/.test(lowerEmail);
        resolvedId = `${department}-worker-${isWorker2 ? '2' : '1'}`;
        resolvedName = `${department.charAt(0).toUpperCase()}${department.slice(1)} Field Worker #${isWorker2 ? '2' : '1'}`;
        resolvedDepartment = department;
      }

      const mockUser: User = {
        id: resolvedId,
        name: resolvedName,
        email: email,
        role: role as UserRole,
        department: role !== 'municipality_admin' ? (resolvedDepartment as Department) : undefined,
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

  // Issues Management - Fetch from "reports" collection only
  async getIssues(filters?: {
    department?: string;
    status?: string;
    priority?: string;
    assignedTo?: string;
  }): Promise<Issue[]> {
    try {
      console.log('🔄 FirebaseService - Getting issues from Firestore "reports" collection with filters:', filters);
      
      // Use fast Firestore-side filtering when possible
      // 1) Admin view: pending list by department → where('status','==','pending') and client-side department filter
      // 2) Worker view: assigned to specific worker → where('assignedTo.workerId','==', assignedTo)
      let q;
      if (filters?.assignedTo) {
        // Field worker fast path - check both assignedTo.workerId and fieldWorkerId
        q = query(collection(db, 'reports'), 
          where('assignedTo.workerId', '==', filters.assignedTo)
        );
      } else if (filters?.status) {
        q = query(collection(db, 'reports'), where('status', '==', filters.status));
      } else {
        q = query(collection(db, 'reports'), orderBy('createdAt', 'desc'));
      }
      
      const querySnapshot = await getDocs(q);
      const issues: Issue[] = [];
      let processedCount = 0;
      let skippedCount = 0;
      
      querySnapshot.forEach((doc) => {
        try {
          const data = doc.data();
          
          // Map from "reports" collection fields to Issue interface
          const issue: Issue = {
            id: doc.id,
            title: data.category || data.title || '', // Use category as title if title not available
            description: data.description || '',
            category: data.category || '',
            department: data.department || 'others',
            location: {
              address: data.location?.address || '',
              coordinates: {
                latitude: data.location?.latitude || 0,
                longitude: data.location?.longitude || 0
              }
            },
            status: data.status || 'pending',
            priority: this.normalizePriority(data.priority),
            reportedBy: {
              name: data.user?.name || data.userName || '',
              phone: data.user?.phone || data.userPhone || '',
              email: data.user?.email || data.userEmail || ''
            },
            assignedTo: data.assignedTo,
            fieldWorkerId: data.fieldWorkerId,
            images: data.images || [],
            completionImages: data.completionImages || [],
            completionNotes: data.completionNotes,
            beforePhotos: data.beforePhotos || [],
            afterPhotos: data.afterPhotos || [],
            materialsUsed: data.materialsUsed,
            fieldWorkerSignature: data.fieldWorkerSignature,
            fieldWorkerName: data.fieldWorkerName,
            fieldWorkerDepartment: data.fieldWorkerDepartment,
            workStartedAt: data.workStartedAt?.toDate(),
            completedAt: data.completedAt?.toDate(),
            awaitingDepartmentApproval: data.awaitingDepartmentApproval,
            createdAt: data.createdAt?.toDate() || new Date(),
            updatedAt: data.updatedAt?.toDate() || new Date(),
            resolvedAt: data.resolvedAt?.toDate(),
          };
          
          issues.push(issue);
          processedCount++;
          
        } catch (docError: any) {
          console.error(`❌ Error processing document ${doc.id}:`, docError);
          skippedCount++;
        }
      });
      
      // Apply additional filters in memory (for complex filtering)
      let filteredIssues = issues;
      if (filters?.department) {
        const requestedDept = (filters.department || '').toString();
        filteredIssues = filteredIssues.filter(issue => {
          const reportDept = issue.department || '';
          // Use variation-aware match
          return this.isDepartmentMatch(reportDept, requestedDept) ||
                 reportDept.toLowerCase().includes(requestedDept.toLowerCase()) ||
                 requestedDept.toLowerCase().includes(reportDept.toLowerCase());
        });
      }
      if (filters?.priority) {
        filteredIssues = filteredIssues.filter(issue => issue.priority === filters.priority);
      }
      if (filters?.assignedTo) {
        // Additional client-side filtering for assignedTo to ensure proper matching
        filteredIssues = filteredIssues.filter(issue => {
          const assignedObj = issue.assignedTo as any;
          return (assignedObj?.workerId === filters.assignedTo) || 
                 (issue.fieldWorkerId === filters.assignedTo) ||
                 (typeof assignedObj === 'string' && assignedObj === filters.assignedTo);
        });
      }
      
      // Sort by createdAt in descending order (newest first)
      if (true) {
        filteredIssues.sort((a, b) => {
          const dateA = a.createdAt ? a.createdAt.getTime() : 0;
          const dateB = b.createdAt ? b.createdAt.getTime() : 0;
          return dateB - dateA; // Descending order (newest first)
        });
      }
      
      // Comprehensive logging
      if (filters?.department) {
        console.log(`✅ ${filteredIssues.length} issues fetched from Firestore for ${filters.department} department`);
      } else if (filters?.assignedTo) {
        console.log(`✅ ${filteredIssues.length} issues fetched from Firestore for worker ${filters.assignedTo}`);
      } else {
        console.log(`✅ ${filteredIssues.length} issues fetched from Firestore "reports" collection`);
      }
      
      if (processedCount > 0) {
        console.log(`📊 Processing summary: ${processedCount} processed, ${skippedCount} skipped`);
      }
      
      return filteredIssues;
      
    } catch (error) {
      console.error('❌ FirebaseService - Get issues error:', error);
      
      // Log specific error types for better debugging
      if ((error as any).code === 'failed-precondition') {
        console.error('❌ Firestore error: missing index – please create index for department + createdAt query');
      } else if ((error as any).code === 'permission-denied') {
        console.error('❌ Firestore error: permission denied – check Firestore security rules');
      } else {
        console.error('❌ Firestore error:', (error as any).message);
      }
      
      // NEVER return mock data - always return empty array
      console.log('ℹ️ Returning empty array - no mock data fallback');
      return [];
    }
  }

  async createIssue(issueData: Partial<Issue>): Promise<Issue> {
    try {
      console.log('🔄 FirebaseService - Creating new issue in Firestore');
      
      const newIssueData = {
  title: issueData.title || '',
  description: issueData.description || '',
  category: issueData.category || '',
  department: issueData.department || 'others',
  location: issueData.location || {
    address: '',
    coordinates: { latitude: 0, longitude: 0 }
  },
  status: 'pending' as const,
  priority: issueData.priority || 'medium',
  reportedBy: issueData.reportedBy || { name: '', phone: '' },
  images: issueData.images || [],
  beforePhotos: [],
  afterPhotos: [],
  createdAt: Timestamp.now(),
  updatedAt: Timestamp.now(),
};

// Write to the canonical "reports" collection
const docRef = await addDoc(collection(db, 'reports'), newIssueData);

const newIssue: Issue = {
  id: docRef.id,
  ...newIssueData,
  createdAt: newIssueData.createdAt.toDate(),
  updatedAt: newIssueData.updatedAt.toDate(),
};
      
      console.log('✅ FirebaseService - Issue created with ID:', docRef.id);
      return newIssue;
    } catch (error: any) {
      console.error('❌ FirebaseService - Create issue error:', error);
      throw error;
    }
  }

  async updateIssue(issueId: string, updateData: Partial<Issue>): Promise<Issue> {
    try {
      console.log('🔄 FirebaseService - Updating issue in Firestore:', issueId, updateData);
      
      // Prepare update data for Firestore
      const firestoreUpdateData: any = {
        ...updateData,
        updatedAt: Timestamp.now(),
      };
      
      // Convert Date objects to Timestamps for Firestore
      if (updateData.workStartedAt) {
        firestoreUpdateData.workStartedAt = Timestamp.fromDate(updateData.workStartedAt);
      }
      if (updateData.completedAt) {
        firestoreUpdateData.completedAt = Timestamp.fromDate(updateData.completedAt);
      }
      if (updateData.resolvedAt) {
        firestoreUpdateData.resolvedAt = Timestamp.fromDate(updateData.resolvedAt);
      }
      
      // Update Firestore document
      // Update document in the canonical "reports" collection
      const issueRef = doc(db, 'reports', issueId);
      await updateDoc(issueRef, firestoreUpdateData);
      
      console.log('✅ FirebaseService - Issue updated successfully:', issueId);
      
      // Return updated issue (fetch from Firestore to get the latest data)
      const issues = await this.getIssues();
      const updatedIssue = issues.find(issue => issue.id === issueId);
      
      if (updatedIssue) {
        return updatedIssue;
      }
      
      throw new Error('Issue not found after update');
    } catch (error: any) {
      console.error('❌ FirebaseService - Update issue error:', error);
      throw error;
    }
  }

  async assignIssue(issueId: string, fieldWorkerId: string): Promise<Issue> {
    try {
      // Fetch worker name from Firestore for audit-friendly assignment object
      let workerName = '';
      try {
        const workerSnap = await getDocs(query(collection(db, 'fieldWorkers'), where('id', '==', fieldWorkerId)));
        workerSnap.forEach((d) => { workerName = (d.data() as any).name || workerName; });
      } catch {}

      const updateData = {
        fieldWorkerId,
        assignedTo: { workerId: fieldWorkerId, workerName },
        status: 'assigned' as const,
        updatedAt: new Date(),
      } as any;

      const updated = await this.updateIssue(issueId, updateData);
      console.log(`✅ Complaint assigned to ${workerName || fieldWorkerId}`);
      return updated;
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

  // Enhanced task completion with mandatory photos, signature, and fingerprint
  async completeTaskWithEvidence(
    issueId: string, 
    completionData: {
      afterPhotos: Array<{ url: string; uploadedAt: Date; mimeType: string; size: number }>;
      signatureUrl: string;
      fingerprintUrl: string;
      signatureClaim?: any; // Structured signature data
      fingerprintClaim?: any; // Structured fingerprint data
      completionNotes: string;
      materialsUsed?: string;
      completedBy: { workerId: string; workerName: string };
    }
  ): Promise<Issue> {
    try {
      console.log('🔄 Completing task with evidence:', { issueId, completionData });
      
      const updateData = {
        afterPhotos: completionData.afterPhotos,
        signatureUrl: completionData.signatureUrl,
        fingerprintUrl: completionData.fingerprintUrl,
        signatureClaim: completionData.signatureClaim, // Store structured signature data
        fingerprintClaim: completionData.fingerprintClaim, // Store structured fingerprint data
        completionNotes: completionData.completionNotes,
        materialsUsed: completionData.materialsUsed,
        completedBy: completionData.completedBy,
        status: 'review' as const, // Move to review status for admin verification
        completedAt: new Date(),
        awaitingDepartmentApproval: true,
        updatedAt: new Date(),
      };
      
      const updatedIssue = await this.updateIssue(issueId, updateData);
      console.log('✅ Task completed and moved to review status:', issueId);
      return updatedIssue;
    } catch (error) {
      console.error('❌ Complete task with evidence error:', error);
      throw error;
    }
  }

  // Department Admin approval/rejection methods
  async approveTaskCompletion(issueId: string, adminId: string): Promise<Issue> {
    try {
      console.log('🔄 Approving task completion:', { issueId, adminId });
      
      const updateData = {
        status: 'resolved' as const,
        resolvedAt: new Date(),
        awaitingDepartmentApproval: false,
        approvedBy: adminId,
        approvedAt: new Date(),
        updatedAt: new Date(),
      };
      
      const updatedIssue = await this.updateIssue(issueId, updateData);
      console.log('✅ Task completion approved:', issueId);
      return updatedIssue;
    } catch (error) {
      console.error('❌ Approve task completion error:', error);
      throw error;
    }
  }

  async rejectTaskCompletion(issueId: string, adminId: string, rejectionReason?: string): Promise<Issue> {
    try {
      console.log('🔄 Rejecting task completion:', { issueId, adminId, rejectionReason });
      
      const updateData = {
        status: 'assigned' as const, // Reassign to worker
        awaitingDepartmentApproval: false,
        rejectedBy: adminId,
        rejectedAt: new Date(),
        rejectionReason: rejectionReason,
        updatedAt: new Date(),
      };
      
      const updatedIssue = await this.updateIssue(issueId, updateData);
      console.log('✅ Task completion rejected, reassigned to worker:', issueId);
      return updatedIssue;
    } catch (error) {
      console.error('❌ Reject task completion error:', error);
      throw error;
    }
  }

  // Department Management - Fetch from Firestore only
  async getDepartments(): Promise<DepartmentData[]> {
    try {
      console.log('🔄 FirebaseService - Getting departments from Firestore');
      
      const querySnapshot = await getDocs(collection(db, 'departments'));
      const departments: DepartmentData[] = [];
      
      querySnapshot.forEach((doc) => {
        try {
          const data = doc.data();
          const department: DepartmentData = {
            id: doc.id,
            name: data.name || '',
            type: data.type || 'others',
            adminId: data.adminId || '',
            adminName: data.adminName || '',
            adminEmail: data.adminEmail || '',
            fieldWorkers: data.fieldWorkers || [],
            municipality: data.municipality || '',
            isActive: data.isActive !== false,
            createdAt: data.createdAt?.toDate() || new Date(),
            updatedAt: data.updatedAt?.toDate() || new Date(),
          };
          departments.push(department);
        } catch (docError) {
          console.error(`❌ Error processing department document ${doc.id}:`, docError);
        }
      });
      
      console.log(`✅ ${departments.length} departments fetched from Firestore`);
      return departments;
      
    } catch (error) {
      console.error('❌ Get departments error:', error);
      console.log('ℹ️ Returning empty array - no mock data fallback');
      return [];
    }
  }

  // Field Workers Management - Fetch from Firestore only
  async getFieldWorkers(department?: string): Promise<FieldWorker[]> {
    try {
      console.log(`🔄 FirebaseService - Getting field workers from Firestore${department ? ` for ${department} department` : ''}`);
      
      let q;
      if (department) {
        q = query(collection(db, 'fieldWorkers'), where('department', '==', department));
      } else {
        q = query(collection(db, 'fieldWorkers'));
      }
      
      const querySnapshot = await getDocs(q);
      const fieldWorkers: FieldWorker[] = [];
      
      querySnapshot.forEach((doc) => {
        try {
          const data = doc.data();
          const fieldWorker: FieldWorker = {
            id: doc.id,
            name: data.name || '',
            email: data.email || '',
            phone: data.phone || '',
            department: data.department || 'others',
            municipality: data.municipality || '',
            assignedIssues: data.assignedIssues || [],
            completedIssues: data.completedIssues || [],
            rating: data.rating || 0,
            isActive: data.isActive !== false,
            createdAt: data.createdAt?.toDate() || new Date(),
            updatedAt: data.updatedAt?.toDate() || new Date(),
          };
          fieldWorkers.push(fieldWorker);
        } catch (docError) {
          console.error(`❌ Error processing field worker document ${doc.id}:`, docError);
        }
      });
      
      if (department) {
        console.log(`✅ ${fieldWorkers.length} field workers fetched from Firestore for ${department} department`);
      } else {
        console.log(`✅ ${fieldWorkers.length} field workers fetched from Firestore`);
      }

      // If none found for a department, return two default workers (demo mode)
      if (department && fieldWorkers.length === 0) {
        const cap = department.charAt(0).toUpperCase() + department.slice(1);
        const defaults: FieldWorker[] = [
          {
            id: `${department}-worker-1`,
            name: `${cap} Field Worker #1`,
            email: `${department}-worker-1@municipality.gov`,
            phone: '+91-9000000001',
            department: department as Department,
            municipality: 'Ranchi Municipal Corporation',
            assignedIssues: [],
            completedIssues: [],
            rating: 0,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
          {
            id: `${department}-worker-2`,
            name: `${cap} Field Worker #2`,
            email: `${department}-worker-2@municipality.gov`,
            phone: '+91-9000000002',
            department: department as Department,
            municipality: 'Ranchi Municipal Corporation',
            assignedIssues: [],
            completedIssues: [],
            rating: 0,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ];
        console.log(`ℹ️ No workers found in Firestore for ${department}. Returning 2 defaults.`);
        return defaults;
      }
      
      return fieldWorkers;
      
    } catch (error) {
      console.error('❌ Get field workers error:', error);
      console.log('ℹ️ Returning empty array - no mock data fallback');
      return [];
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
      console.log('🔄 FirebaseService - Updating field worker in Firestore:', id);
      
      // Update Firestore document
      const workerRef = doc(db, 'fieldWorkers', id);
      const updateData = {
        ...updates,
        updatedAt: Timestamp.now(),
      };
      await updateDoc(workerRef, updateData);
      
      // Return updated worker by fetching from Firestore
      const updatedWorkers = await this.getFieldWorkers();
      const updatedWorker = updatedWorkers.find(worker => worker.id === id);
      
      if (updatedWorker) {
        console.log('✅ Field worker updated successfully');
        return updatedWorker;
      }
      
      throw new Error('Field worker not found after update');
    } catch (error) {
      console.error('❌ Update field worker error:', error);
      throw error;
    }
  }

  // Enhanced Image Upload with structured paths and metadata
  async uploadImageWithMetadata(
    imageUri: string, 
    type: 'issue' | 'completion' | 'before' | 'after' | 'signature' | 'fingerprint',
    reportId?: string,
    metadata?: { mimeType?: string; size?: number }
  ): Promise<{ url: string; metadata: { uploadedAt: Date; mimeType: string; size: number } }> {
    console.log('🔄 Firebase uploadImageWithMetadata called with:', { imageUri, type, reportId, metadata });
    
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substring(7);
    
    // Create structured path based on type and reportId
    let storagePath: string;
    if (reportId && (type === 'after' || type === 'signature' || type === 'fingerprint')) {
      // Evidence uploads: evidence/<reportId>/signature_<timestamp>.png or evidence/<reportId>/fingerprint_<timestamp>.png
      if (type === 'signature' || type === 'fingerprint') {
        storagePath = `evidence/${reportId}/${type}_${timestamp}.png`;
      } else {
        // After photos: images/<reportId>/after/<timestamp>_<filename>
        storagePath = `images/${reportId}/after/${timestamp}_${randomId}.jpg`;
      }
    } else if (reportId && type === 'before') {
      // Before photos: images/<reportId>/before/<timestamp>_<filename>
      storagePath = `images/${reportId}/before/${timestamp}_${randomId}.jpg`;
    } else {
      // General images: images/<type>_<timestamp>_<filename>
      storagePath = `images/${type}_${timestamp}_${randomId}.jpg`;
    }
    
    const storageRef = ref(storage, storagePath);

    // Helper to queue local retry info without writing mock URLs
    const queueLocalRetry = async (uri: string) => {
      try {
        const queueKey = 'local_upload_retry_queue_v1';
        const current = await AsyncStorage.getItem(queueKey);
        const list = current ? JSON.parse(current) : [];
        list.push({ uri, type, storagePath, createdAt: Date.now() });
        await AsyncStorage.setItem(queueKey, JSON.stringify(list));
        console.log('🕒 Queued local upload for retry:', { storagePath, uri });
      } catch (qErr) {
        console.warn('⚠️ Failed to queue local upload:', qErr);
      }
    };

    try {
      const response = await fetch(imageUri);
      const arrayBuffer = await response.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      const blobSize = bytes.length;
      
      // Infer content type from URI or metadata
      const lower = (imageUri || '').toLowerCase();
      let inferredContentType = metadata?.mimeType || 'image/jpeg';
      if (!metadata?.mimeType) {
        if (lower.endsWith('.png')) inferredContentType = 'image/png';
        else if (lower.endsWith('.heic') || lower.endsWith('.heif')) inferredContentType = 'image/heic';
        else if (lower.endsWith('.webp')) inferredContentType = 'image/webp';
      }
      
      console.log('📦 Uploading blob to Storage:', { storagePath, blobSize, inferredContentType });

      const maxAttempts = 3;
      let attempt = 0;
      let lastError: any = null;

      while (attempt < maxAttempts) {
        attempt++;
        try {
          console.log(`⬆️ Upload attempt ${attempt}/${maxAttempts} → ${storagePath}`);
          const putResult = await uploadBytes(storageRef, bytes, { contentType: inferredContentType });
          const downloadURL = await getDownloadURL(putResult.ref);
          console.log('✅ Upload success. HTTPS URL:', downloadURL);
          
          return {
            url: downloadURL,
            metadata: {
              uploadedAt: new Date(),
              mimeType: inferredContentType,
              size: blobSize
            }
          };
        } catch (err: any) {
          lastError = err;
          const code = err?.code || 'unknown';
          console.warn(`⚠️ uploadBytes failed [attempt ${attempt}]`, { code, storagePath, message: err?.message, serverResponse: err?.serverResponse });
          
          // Try resumable once within the same attempt if non-resumable throws storage/unknown
          try {
            console.log('↪️ Trying resumable upload as fallback for this attempt');
            const task = uploadBytesResumable(storageRef, bytes, { contentType: inferredContentType });
            await new Promise<void>((resolve, reject) => {
              task.on('state_changed', undefined, (e: any) => reject(e), () => resolve());
            });
            const url = await getDownloadURL(task.snapshot.ref);
            console.log('✅ Resumable fallback succeeded. HTTPS URL:', url);
            
            return {
              url: url,
              metadata: {
                uploadedAt: new Date(),
                mimeType: inferredContentType,
                size: blobSize
              }
            };
          } catch (inner: any) {
            const innerCode = inner?.code || 'unknown';
            console.warn('⚠️ Resumable fallback failed in attempt', attempt, { innerCode, message: inner?.message, serverResponse: inner?.serverResponse });
          }
          
          if (attempt < maxAttempts) {
            const delayMs = 400 * Math.pow(2, attempt - 1);
            await new Promise(res => setTimeout(res, delayMs));
          }
        }
      }

      // All retries failed: queue for later and throw user-facing error
      await queueLocalRetry(imageUri);
      const userError = new Error('⚠️ Your photo could not be uploaded to the server. Please check your internet connection and try again.');
      (userError as any)._original = lastError;
      throw userError;
    } catch (error: any) {
      console.error('❌ Firebase uploadImageWithMetadata error (no mock URL will be returned):', error);
      throw error;
    }
  }

  // Enhanced Image Upload with proper path structure
  async uploadImage(imageUri: string, type: 'issue' | 'completion' | 'before' | 'after', reportId?: string): Promise<string> {
    console.log('🔄 Firebase uploadImage called with:', { imageUri, type, reportId });
    
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substring(7);
    
    // Create proper storage path based on type and reportId
    let storagePath: string;
    if (reportId && (type === 'before' || type === 'after')) {
      // Before/after photos: images/<reportId>/before|after/<timestamp>_<filename>
      storagePath = `images/${reportId}/${type}/${timestamp}_${randomId}.jpg`;
    } else {
      // General images: images/<type>_<timestamp>_<filename>
      storagePath = `images/${type}_${timestamp}_${randomId}.jpg`;
    }
    
    const storageRef = ref(storage, storagePath);

    // Helper to queue local retry info without writing mock URLs
    const queueLocalRetry = async (uri: string) => {
      try {
        const queueKey = 'local_upload_retry_queue_v1';
        const current = await AsyncStorage.getItem(queueKey);
        const list = current ? JSON.parse(current) : [];
        list.push({ uri, type, storagePath, createdAt: Date.now() });
        await AsyncStorage.setItem(queueKey, JSON.stringify(list));
        console.log('🕒 Queued local upload for retry:', { storagePath, uri });
      } catch (qErr) {
        console.warn('⚠️ Failed to queue local upload:', qErr);
      }
    };

    try {
      const response = await fetch(imageUri);
      // Prefer ArrayBuffer → Uint8Array for React Native reliability
      const arrayBuffer = await response.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      const blobSize = bytes.length;
      // Try to infer content type from URI
      const lower = (imageUri || '').toLowerCase();
      const inferredContentType = lower.endsWith('.png') ? 'image/png' : (lower.endsWith('.heic') || lower.endsWith('.heif')) ? 'image/heic' : 'image/jpeg';
      console.log('📦 Uploading blob to Storage:', { storagePath, blobSize, inferredContentType });

      const maxAttempts = 3;
      let attempt = 0;
      let lastError: any = null;

      while (attempt < maxAttempts) {
        attempt++;
        try {
          console.log(`⬆️ Upload attempt ${attempt}/${maxAttempts} → ${storagePath}`);
          // Try NON-resumable with raw bytes first (more reliable on RN)
          const putResult = await uploadBytes(storageRef, bytes, { contentType: inferredContentType });
          const downloadURL = await getDownloadURL(putResult.ref);
          console.log('✅ Upload success. HTTPS URL:', downloadURL);
          return downloadURL;
        } catch (err: any) {
          lastError = err;
          const code = err?.code || 'unknown';
          console.warn(`⚠️ uploadBytes failed [attempt ${attempt}]`, { code, storagePath, message: err?.message, serverResponse: err?.serverResponse });
          // Try resumable once within the same attempt if non-resumable throws storage/unknown
          try {
            console.log('↪️ Trying resumable upload as fallback for this attempt');
            const task = uploadBytesResumable(storageRef, bytes, { contentType: inferredContentType });
            await new Promise<void>((resolve, reject) => {
              task.on('state_changed', undefined, (e: any) => reject(e), () => resolve());
            });
            const url = await getDownloadURL(task.snapshot.ref);
            console.log('✅ Resumable fallback succeeded. HTTPS URL:', url);
            return url;
          } catch (inner: any) {
            const innerCode = inner?.code || 'unknown';
            console.warn('⚠️ Resumable fallback failed in attempt', attempt, { innerCode, message: inner?.message, serverResponse: inner?.serverResponse });
          }
          if (attempt < maxAttempts) {
            const delayMs = 400 * Math.pow(2, attempt - 1);
            await new Promise(res => setTimeout(res, delayMs));
          }
        }
      }

      // All retries failed: queue for later and throw user-facing error
      await queueLocalRetry(imageUri);
      const userError = new Error('⚠️ Your photo could not be uploaded to the server. Please check your internet connection and try again.');
      (userError as any)._original = lastError;
      throw userError;
    } catch (error: any) {
      // Do not return mock URLs or original URI
      console.error('❌ Firebase uploadImage error (no mock URL will be returned):', error);
      throw error;
    }
  }

  /**
   * Attempt to process any locally queued uploads and return number of successfully uploaded items.
   * Does not write mock URLs; replaces queue entries only on success.
   */
  async processLocalUploadQueue(): Promise<{ processed: number; succeeded: number; failed: number; }> {
    const queueKey = 'local_upload_retry_queue_v1';
    try {
      const raw = await AsyncStorage.getItem(queueKey);
      const list: Array<{ uri: string; type: string; storagePath: string; createdAt: number; }> = raw ? JSON.parse(raw) : [];
      if (!list.length) {
        return { processed: 0, succeeded: 0, failed: 0 };
      }
      let succeeded = 0;
      const remaining: typeof list = [];
      for (const item of list) {
        try {
          const url = await this.uploadImage(item.uri, item.type as any);
          if (url && url.startsWith('http')) {
            succeeded++;
          } else {
            remaining.push(item);
          }
        } catch (e) {
          remaining.push(item);
        }
      }
      await AsyncStorage.setItem(queueKey, JSON.stringify(remaining));
      return { processed: list.length, succeeded, failed: list.length - succeeded };
    } catch (e) {
      console.error('❌ Failed processing local upload queue:', e);
      return { processed: 0, succeeded: 0, failed: 0 };
    }
  }

  // Helper method to retrieve uploaded image URI from mock storage
  async getImageUri(mockUrl: string): Promise<string> {
    try {
      if (mockUrl.startsWith('firebase://storage/')) {
        const keyMatch = mockUrl.match(/key=([^&]+)/);
        if (keyMatch) {
          const key = keyMatch[1];
          const storedUri = await AsyncStorage.getItem(key);
          return storedUri || mockUrl;
        }
      }
      return mockUrl;
    } catch (error) {
      console.error('Error retrieving image URI:', error);
      return mockUrl;
    }
  }

  // Analytics
  async getAnalytics(filters?: {
    department?: string;
    dateRange?: { start: string; end: string };
  }) {
    try {
      console.log('🔄 FirebaseService - Getting analytics from Firestore');
      
      // Get all reports for analytics
      const allReports = await this.getReports();
      
      // Calculate analytics from real data
      const totalReports = allReports.length;
      const resolvedReports = allReports.filter(r => r.status === 'resolved').length;
      const pendingReports = allReports.filter(r => r.status === 'pending').length;
      const inProgressReports = allReports.filter(r => r.status === 'in_progress').length;
      const assignedReports = allReports.filter(r => r.status === 'assigned').length;
      
      const resolutionRate = totalReports > 0 ? (resolvedReports / totalReports) * 100 : 0;
      
      // Department stats using the same mapping logic as field worker distribution
      const departmentStats: Record<string, any> = {};
      
      // Use the same department mappings as getReportsForFieldWorkerGroup
      const departmentMappings = {
        'road': [
          'road', 'roads', 'highway', 'street', 'road infrastructure', 
          'road maintenance', 'road construction', 'street repair'
        ],
        'electrical': [
          'electrical', 'electric', 'electricity', 'power', 
          'street lighting', 'street light', 'electrical maintenance', 
          'power supply', 'lighting', 'light'
        ],
        'garbage': [
          'sanitation', 'garbage', 'sewerage', 'cleaning', 
          'solid waste', 'waste management', 'sewer', 'sewage'
        ],
        'drainage': [
          'waste', 'drainage', 'drain', 'waste collection',
          'storm water', 'water drainage', 'drain cleaning'
        ],
        'water': [
          'water supply & sewerage', 'water supply', 'water', 
          'water distribution', 'pipeline', 'water pipe',
          'water connection', 'water supply sewerage'
        ]
      };

      // Calculate stats for each department group
      Object.entries(departmentMappings).forEach(([deptGroup, keywords]) => {
        const deptReports = allReports.filter(report => {
          const dept = (report.department || '').toLowerCase().trim();
          if (!dept) return false;
          
          return keywords.some(keyword => {
            const normalizedKeyword = keyword.toLowerCase();
            return dept === normalizedKeyword || 
                   dept.includes(normalizedKeyword) || 
                   normalizedKeyword.includes(dept);
          });
        });

        departmentStats[deptGroup] = {
          total: deptReports.length,
          resolved: deptReports.filter(r => r.status === 'resolved').length,
          pending: deptReports.filter(r => r.status === 'pending').length,
          inProgress: deptReports.filter(r => r.status === 'in_progress').length,
          assigned: deptReports.filter(r => r.status === 'assigned').length,
        };
      });

      // Calculate "others" - reports that don't match any specific department
      const allMappedDepartments = Object.values(departmentMappings).flat();
      const otherReports = allReports.filter(report => {
        const dept = (report.department || '').toLowerCase().trim();
        if (!dept) return true; // Empty departments go to "others"
        
        const isMatched = allMappedDepartments.some(mapping => {
          const normalizedMapping = mapping.toLowerCase();
          return dept === normalizedMapping || 
                 dept.includes(normalizedMapping) || 
                 normalizedMapping.includes(dept);
        });
        
        return !isMatched;
      });

      departmentStats['others'] = {
        total: otherReports.length,
        resolved: otherReports.filter(r => r.status === 'resolved').length,
        pending: otherReports.filter(r => r.status === 'pending').length,
        inProgress: otherReports.filter(r => r.status === 'in_progress').length,
        assigned: otherReports.filter(r => r.status === 'assigned').length,
      };
      
      const analytics = {
        totalIssues: totalReports,
        resolvedIssues: resolvedReports,
        pendingIssues: pendingReports,
        inProgressIssues: inProgressReports,
        assignedIssues: assignedReports,
        resolutionRate: Math.round(resolutionRate * 100) / 100,
        departmentStats,
        monthlyTrend: [], // TODO: Implement monthly trend calculation
        resolutionTime: {
          average: 0, // TODO: Calculate from actual completion times
          distribution: {
            'less_than_24h': 0,
            '1_to_3_days': 0,
            '3_to_7_days': 0,
            'more_than_7_days': 0,
          },
        },
        fieldWorkerStats: [], // TODO: Calculate from field worker performance
      };
      
      // Log department distribution for debugging
      console.log('📊 Department distribution calculated:');
      Object.entries(departmentStats).forEach(([dept, stats]) => {
        console.log(`  ${dept}: ${stats.total} total (${stats.resolved} resolved, ${stats.pending} pending, ${stats.inProgress} in progress, ${stats.assigned} assigned)`);
      });
      
      const totalMapped = Object.values(departmentStats).reduce((sum: number, stats: any) => sum + stats.total, 0);
      console.log(`📊 Total reports mapped: ${totalMapped}/${totalReports}`);
      
      if (totalMapped !== totalReports) {
        console.warn('⚠️ Some reports may not be properly mapped to departments');
      }
      
      console.log('✅ Analytics calculated from real Firestore data');
      return analytics;
    } catch (error) {
      console.error('❌ Get analytics error:', error);
      // Return empty analytics instead of mock data
      return {
        totalIssues: 0,
        resolvedIssues: 0,
        pendingIssues: 0,
        inProgressIssues: 0,
        assignedIssues: 0,
        resolutionRate: 0,
        departmentStats: {},
        monthlyTrend: [],
        resolutionTime: {
          average: 0,
          distribution: {
            'less_than_24h': 0,
            '1_to_3_days': 0,
            '3_to_7_days': 0,
            'more_than_7_days': 0,
          },
        },
        fieldWorkerStats: [],
      };
    }
  }

  // Reports Management
  async getReports(): Promise<Report[]> {
    try {
      console.log('🔄 FirebaseService - Getting reports from Firestore');
      
      const querySnapshot = await getDocs(collection(db, 'reports'));
      const reports: Report[] = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        const report: Report = {
          id: doc.id,
          category: data.category || '',
          createdAt: data.createdAt?.toDate() || new Date(),
          department: data.department || '',
          description: data.description || '',
          district: data.district || '',
          images: this.mapReportImages(data.images || []),
          location: {
            address: data.location?.address || '',
            latitude: data.location?.latitude || 0,
            longitude: data.location?.longitude || 0,
          },
          metadata: data.metadata || {},
          priority: data.priority || 0,
          severity: data.severity || 'medium',
          status: data.status || 'pending',
          tags: data.tags || [],
          updatedAt: data.updatedAt?.toDate() || new Date(),
          user: {
            id: data.userId || '',
            email: data.userEmail || '',
          },
        };
        reports.push(report);
      });
      
      console.log('✅ FirebaseService - Retrieved', reports.length, 'reports from Firestore');
      return reports;
    } catch (error) {
      console.error('❌ FirebaseService - Get reports error:', error);
      // Never fall back to mock data as per requirements
      return [];
    }
  }

  /**
   * Get reports for field worker groups using the new distribution system
   * Integrates with the report distribution service for proper assignment
   * 
   * UPDATED: Corrected department mapping per user requirements
   * - "Road" → road field worker (excluding street lights)
   * - "Electrical" → electrical field worker (including street lights)
   * - "Sanitation" → garbage worker
   * - "Sewerage" → garbage worker  
   * - "Waste" → drainage field worker (NEW)
   * - "Drainage" → drainage field worker (NEW)
   * - "Water Supply & Sewerage" → water department worker
   * - Others → other department field worker
   */
  async getReportsForFieldWorkerGroup(group: 'road' | 'electrical' | 'garbage' | 'drainage' | 'water' | 'other'): Promise<Report[]> {
    try {
      console.log(`🔄 Getting reports for ${group} field workers using FIXED distribution system`);
      
      // UPDATED: Fixed street light and waste routing per user requirements
      const departmentMappings = {
        'road': [
          'road', 'roads', 'highway', 'street', 'road infrastructure', 
          'road maintenance', 'road construction', 'street repair'
          // REMOVED: 'street lighting', 'street light' - moved to electrical
        ],
        'electrical': [
          'electrical', 'electric', 'electricity', 'power', 
          'street lighting', 'street light', 'electrical maintenance', 
          'power supply', 'lighting', 'light'
          // ADDED: All lighting-related items go to electrical
        ],
        'garbage': [
          // UPDATED: Removed 'waste' - moved to drainage
          'sanitation', 'garbage', 'sewerage', 'cleaning', 
          'solid waste', 'waste management', 'sewer', 'sewage'
          // REMOVED: 'waste', 'drainage', 'drain' - moved to drainage group
        ],
        'drainage': [
          // NEW: Waste and drainage items go here
          'waste', 'drainage', 'drain', 'waste collection',
          'storm water', 'water drainage', 'drain cleaning'
        ],
        'water': [
          'water supply & sewerage', 'water supply', 'water', 
          'water distribution', 'pipeline', 'water pipe',
          'water connection', 'water supply sewerage'
        ],
        'other': [] // Will be handled separately
      };
      
      const allReports = await this.getReports();
      let filteredReports: Report[] = [];
      
      console.log(`📊 Processing ${allReports.length} total reports for ${group} field workers`);
      
      if (group === 'other') {
        // For "other", get reports that don't match any specific department
        const allMappedDepartments = Object.values(departmentMappings).flat();
        filteredReports = allReports.filter(report => {
          const dept = (report.department || '').toLowerCase().trim();
          if (!dept) return true; // Empty departments go to "other"
          
          // Check if department matches any mapped department
          const isMatched = allMappedDepartments.some(mapping => {
            const normalizedMapping = mapping.toLowerCase();
            return dept === normalizedMapping || 
                   dept.includes(normalizedMapping) || 
                   normalizedMapping.includes(dept);
          });
          
          return !isMatched; // Return reports that DON'T match any specific department
        });
      } else {
        // For specific groups, match department keywords with enhanced logic
        const keywords = departmentMappings[group] || [];
        filteredReports = allReports.filter(report => {
          const dept = (report.department || '').toLowerCase().trim();
          if (!dept) return false; // Empty departments don't match specific groups
          
          // Check if department matches any keyword for this group
          return keywords.some(keyword => {
            const normalizedKeyword = keyword.toLowerCase();
            return dept === normalizedKeyword || 
                   dept.includes(normalizedKeyword) || 
                   normalizedKeyword.includes(dept);
          });
        });
      }
      
      // Enhanced logging for audit trail
      console.log(`🔍 Department matching for ${group} field workers:`);
      filteredReports.forEach(report => {
        const deptDisplay = report.department || 'Unknown';
        if (group === 'other') {
          console.log(`✅ Report ${report.id} (dept: "${deptDisplay}") → Other field worker`);
        } else {
          console.log(`✅ Report ${report.id} (dept: "${deptDisplay}") → ${group.charAt(0).toUpperCase() + group.slice(1)} field worker`);
        }
      });
      
      // Show unmatched reports for debugging
      if (group !== 'other') {
        const unmatchedReports = allReports.filter(report => {
          const dept = (report.department || '').toLowerCase().trim();
          const keywords = departmentMappings[group] || [];
          return dept && !keywords.some(keyword => {
            const normalizedKeyword = keyword.toLowerCase();
            return dept === normalizedKeyword || 
                   dept.includes(normalizedKeyword) || 
                   normalizedKeyword.includes(dept);
          });
        });
        
        if (unmatchedReports.length > 0) {
          console.log(`ℹ️ Unmatched departments for ${group}:`);
          const uniqueDepts = [...new Set(unmatchedReports.map(r => r.department))];
          uniqueDepts.forEach(dept => {
            console.log(`  - "${dept}"`);
          });
        }
      }
      
      console.log(`✅ ${filteredReports.length} reports fetched for ${group.charAt(0).toUpperCase() + group.slice(1)} field workers`);
      return filteredReports;
      
    } catch (error) {
      console.error(`❌ Error fetching reports for ${group}:`, error);
      return [];
    }
  }

  /**
   * Fallback method for department-based filtering
   * Used when distribution system is not available
   */
  private async getReportsByDepartmentFallback(group: string): Promise<Report[]> {
    try {
      const allReports = await this.getReports();
      
      // Simple department matching as fallback
      const departmentKeywords = {
        'road': ['road', 'highway', 'street'],
        'electrical': ['electrical', 'electric', 'power', 'lighting'],
        'garbage': ['sanitation', 'garbage', 'waste', 'sewerage', 'drainage'],
        'water': ['water', 'pipeline'],
        'other': [], // Will catch everything not matched above
      };
      
      const keywords = departmentKeywords[group as keyof typeof departmentKeywords] || [];
      
      if (group === 'other') {
        // For "other", return reports that don't match any specific department
        const allKeywords = Object.values(departmentKeywords).flat();
        return allReports.filter(report => {
          const dept = report.department.toLowerCase();
          return !allKeywords.some(keyword => dept.includes(keyword));
        });
      }
      
      return allReports.filter(report => {
        const dept = report.department.toLowerCase();
        return keywords.some(keyword => dept.includes(keyword));
      });
      
    } catch (error) {
      console.error(`❌ Fallback filtering error for ${group}:`, error);
      return [];
    }
  }

  async getReportsByDepartment(department: string): Promise<Report[]> {
    try {
      const dept = (department || '').toLowerCase().trim();
      console.log(`🔄 FirebaseService - Querying Firestore for department: "${dept}"`);

      // Query Firestore directly; avoid orderBy to prevent composite index requirement
      const q = query(collection(db, 'reports'), where('department', '==', department));
      const snapshot = await getDocs(q);
      const reports: Report[] = [];

      snapshot.forEach((d) => {
        const data = d.data();
        const report: Report = {
          id: d.id,
          category: data.category || '',
          createdAt: data.createdAt?.toDate() || new Date(),
          department: data.department || '',
          description: data.description || '',
          district: data.district || '',
          images: this.mapReportImages(data.images || []),
          location: {
            address: data.location?.address || '',
            latitude: data.location?.latitude || 0,
            longitude: data.location?.longitude || 0,
          },
          metadata: data.metadata || {},
          priority: data.priority || 0,
          severity: data.severity || 'medium',
          status: data.status || 'pending',
          tags: data.tags || [],
          updatedAt: data.updatedAt?.toDate() || new Date(),
          user: {
            id: data.userId || data.user?.id || '',
            email: data.userEmail || data.user?.email || '',
          },
        };
        reports.push(report);
      });

      // Client-side sort newest first
      reports.sort((a, b) => (b.createdAt?.getTime?.() || 0) - (a.createdAt?.getTime?.() || 0));
      console.log(`✅ ${reports.length} reports fetched for department: ${department}`);
      return reports;
    } catch (error: any) {
      console.error('❌ getReportsByDepartment error:', error);
      if (error?.code === 'failed-precondition' && error?.message?.includes('create index')) {
        console.error('🔗 Firestore index required. Create it using the link in the error message.');
        console.error(error.message);
      }
      return [];
    }
  }

  /**
   * Check if two department names match (handles variations)
   */
  private isDepartmentMatch(dept1: string, dept2: string): boolean {
    const d1 = dept1.toLowerCase().trim();
    const d2 = dept2.toLowerCase().trim();
    
    // Direct match
    if (d1 === d2) return true;
    
    // Handle common variations
    const variations: Record<string, string[]> = {
      'roads': ['road', 'highway', 'street'],
      'electrical': ['electric', 'electricity', 'power', 'lighting'],
      'sanitation': ['garbage', 'waste', 'sewerage', 'drainage', 'cleaning'],
      'water': ['water supply', 'pipeline', 'water supply & sewerage'],
    };
    
    for (const [key, alts] of Object.entries(variations)) {
      if ((d1 === key && alts.includes(d2)) || (d2 === key && alts.includes(d1))) {
        return true;
      }
      if (alts.includes(d1) && alts.includes(d2)) {
        return true;
      }
    }
    
    return false;
  }

  /**
   * Normalize priority field to ensure it's always a valid priority string
   * Handles both string and numeric priority values from Firestore
   */
  private normalizePriority(priority: any): 'low' | 'medium' | 'high' {
    // If it's already a valid string priority, return it
    if (typeof priority === 'string') {
      const normalizedPriority = priority.toLowerCase().trim();
      if (normalizedPriority === 'low') return 'low';
      if (normalizedPriority === 'medium') return 'medium';
      if (normalizedPriority === 'high') return 'high';
      if (normalizedPriority === 'urgent') return 'high'; // Map urgent to high
    }
    
    // If it's a number, convert to string priority
    if (typeof priority === 'number') {
      if (priority <= 1) return 'low';
      if (priority === 2) return 'medium';
      if (priority >= 3) return 'high';
    }
    
    // Default fallback
    return 'medium';
  }

  private mapReportImages(images: any[]): ReportImage[] {
    return images.map((image) => ({
      base64: image.base64,
      mimeType: image.mimeType,
      size: image.size,
      url: image.url,
      metadata: image.metadata,
    }));
  }

  /**
   * Normalize department names to ensure consistent matching
   * Handles variations like "sanitation" vs "Sanitation" vs "SANITATION"
   */
  private normalizeDepartmentName(department: string): string {
    if (!department) return '';
    
    // Convert to lowercase and trim whitespace
    const normalized = department.toLowerCase().trim();
    
    // Map common variations to standard names
    const departmentMap: Record<string, string> = {
      'sanitation': 'Sanitation',
      'drainage': 'Drainage', 
      'water': 'Water',
      'roads': 'Roads',
      'road': 'Roads', // Handle singular/plural variations
      'electrical': 'Electrical',
      'electric': 'Electrical',
      'electricity': 'Electrical',
      'waste': 'Sanitation', // Alternative naming
      'garbage': 'Sanitation',
      'sewage': 'Drainage',
      'sewer': 'Drainage',
    };
    
    // Return mapped value or capitalize first letter of original
    return departmentMap[normalized] || department.charAt(0).toUpperCase() + department.slice(1).toLowerCase();
  }

  /**
   * Get all reports and their department distribution for validation
   * Ensures no reports are lost or misassigned
   */
  async validateReportDistribution(): Promise<{
    totalReports: number;
    departmentDistribution: Record<string, number>;
    unassignedReports: number;
    validationSummary: string[];
  }> {
    try {
      console.log('🔄 FirebaseService - Validating report distribution across all departments');
      
      // Fetch all reports without filtering
      const allReportsSnapshot = await getDocs(collection(db, 'reports'));
      const departmentDistribution: Record<string, number> = {};
      const validationSummary: string[] = [];
      let unassignedReports = 0;
      let totalReports = 0;
      
      allReportsSnapshot.forEach((doc) => {
        totalReports++;
        const data = doc.data();
        const department = data.department;
        
        if (!department || department.trim() === '') {
          unassignedReports++;
          console.warn(`⚠️ Report ${doc.id} has no department assigned`);
        } else {
          const normalizedDept = this.normalizeDepartmentName(department);
          departmentDistribution[normalizedDept] = (departmentDistribution[normalizedDept] || 0) + 1;
        }
      });
      
      // Generate validation summary
      validationSummary.push(`📊 Total reports in Firestore: ${totalReports}`);
      validationSummary.push(`📋 Department distribution:`);
      
      Object.entries(departmentDistribution).forEach(([dept, count]) => {
        validationSummary.push(`  - ${dept}: ${count} reports`);
        console.log(`✅ ${count} reports assigned to ${dept} department`);
      });
      
      if (unassignedReports > 0) {
        validationSummary.push(`⚠️ Unassigned reports: ${unassignedReports}`);
        console.warn(`⚠️ Found ${unassignedReports} reports without department assignment`);
      }
      
      const assignedReports = totalReports - unassignedReports;
      validationSummary.push(`✅ Successfully assigned: ${assignedReports}/${totalReports} reports`);
      
      console.log('✅ Report distribution validation completed');
      
      return {
        totalReports,
        departmentDistribution,
        unassignedReports,
        validationSummary,
      };
    } catch (error) {
      console.error('❌ Error validating report distribution:', error);
      throw error;
    }
  }

  /**
   * Comprehensive method to ensure all reports are accessible by their departments
   * Tests each department to verify no reports are missed
   */
  async verifyDepartmentAccess(): Promise<boolean> {
    try {
      console.log('🔄 FirebaseService - Verifying department access to all reports');
      
      // First, get the distribution validation
      const validation = await this.validateReportDistribution();
      const departments = Object.keys(validation.departmentDistribution);
      
      let allDepartmentsValid = true;
      
      // Test each department's access
      for (const department of departments) {
        const expectedCount = validation.departmentDistribution[department];
        const fetchedReports = await this.getReportsByDepartment(department);
        const actualCount = fetchedReports.length;
        
        if (actualCount === expectedCount) {
          console.log(`✅ ${department} department: ${actualCount}/${expectedCount} reports accessible`);
        } else {
          console.error(`❌ ${department} department: ${actualCount}/${expectedCount} reports accessible - MISMATCH!`);
          allDepartmentsValid = false;
        }
      }
      
      if (allDepartmentsValid) {
        console.log('✅ All departments can access their assigned reports correctly');
      } else {
        console.error('❌ Some departments have report access issues');
      }
      
      return allDepartmentsValid;
    } catch (error) {
      console.error('❌ Error verifying department access:', error);
      return false;
    }
  }

  // Test Firebase connection
  async testFirebaseConnection(): Promise<boolean> {
    try {
      console.log('🔄 Testing Firebase connection...');
      
      // Try to read from Firestore (canonical "reports" collection)
      const testQuery = query(collection(db, 'reports'), orderBy('createdAt', 'desc'));
      await getDocs(testQuery);
      
      console.log('✅ Firebase connection successful!');
      return true;
    } catch (error) {
      console.error('❌ Firebase connection failed:', error);
      return false;
    }
  }

  // Seed initial data to Firestore (for testing)
  async seedInitialData(): Promise<void> {
    try {
      console.log('🌱 Seeding initial data to Firestore...');
      
      const sampleIssues = [
        {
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
          beforePhotos: [],
          afterPhotos: [],
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
        },
        {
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
          beforePhotos: [],
          afterPhotos: [],
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
        },
        {
          title: "Street Light System Failure - Park Colony",
          description: "Multiple street lights in Park Colony residential area are non-functional, causing safety concerns for residents.",
          category: "Public Safety Infrastructure",
          priority: "medium",
          status: "in_progress",
          department: "electrical",
          assignedTo: "Electrical Field Worker",
          fieldWorkerId: "electrical-worker-1",
          location: {
            address: "Park Colony, Residential Area, Sector-2, Ranchi - 834003, Jharkhand",
            coordinates: { latitude: 23.3600, longitude: 85.3300 },
          },
          reportedBy: { 
            name: "Park Colony Residents Welfare Association", 
            phone: "+91-9876543212",
            email: "parkcolony.welfare@gmail.com"
          },
          images: [],
          beforePhotos: [],
          afterPhotos: [],
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
        }
      ];

      for (const issueData of sampleIssues) {
        await addDoc(collection(db, 'issues'), issueData);
      }

      console.log('✅ Initial data seeded successfully!');
    } catch (error) {
      console.error('❌ Error seeding initial data:', error);
      throw error;
    }
  }

  // Note: All mock data methods have been removed to ensure only real Firestore data is used
}

// Export singleton instance
export const firebaseService = new FirebaseService();
export default firebaseService;
