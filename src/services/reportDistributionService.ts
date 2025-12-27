import { collection, getDocs, query, where, orderBy } from 'firebase/firestore';
import { db } from '../config/firebase';
import { Report, ReportImage } from './firebaseService';

/**
 * Field Worker Group Types for Report Distribution
 */
export type FieldWorkerGroup = 
  | 'road_field_worker'
  | 'electrical_field_worker' 
  | 'garbage_field_worker'
  | 'drainage_field_worker'
  | 'water_department_field_worker'
  | 'other_department_field_worker';

/**
 * Report Assignment Result
 */
export interface ReportAssignment {
  reportId: string;
  originalDepartment: string;
  normalizedDepartment: string;
  assignedToGroup: FieldWorkerGroup;
  report: Report;
  assignmentTimestamp: Date;
}

/**
 * Distribution Statistics
 */
export interface DistributionStats {
  totalReports: number;
  successfulAssignments: number;
  failedAssignments: number;
  assignmentsByGroup: Record<FieldWorkerGroup, number>;
  departmentMapping: Record<string, FieldWorkerGroup>;
  processingErrors: string[];
  validationSummary: string[];
}

/**
 * Report Distribution Service
 * 
 * Ensures every report from Firestore "reports" collection is correctly assigned
 * to the appropriate field worker group based on department mapping rules.
 */
class ReportDistributionService {
  
  /**
   * Department to Field Worker Group Mapping
   * UPDATED: Fixed mapping to ensure proper distribution
   * Based on requirements:
   * - "Road" → road field worker
   * - "Electrical" → electrical field worker  
   * - "Sanitation" → garbage worker
   * - "Sewerage" → garbage worker
   * - "Water Supply & Sewerage" → water department worker
   * - Others → other department field worker
   */
  private readonly departmentMapping: Record<string, FieldWorkerGroup> = {
    // Roads Department - Various forms
    'roads': 'road_field_worker',
    'road': 'road_field_worker',
    'road infrastructure': 'road_field_worker',
    'highway': 'road_field_worker',
    'street': 'road_field_worker',
    'road maintenance': 'road_field_worker',
    'road construction': 'road_field_worker',
    'street repair': 'road_field_worker',
    
    // Electrical Department - Various forms
    'electrical': 'electrical_field_worker',
    'electric': 'electrical_field_worker',
    'electricity': 'electrical_field_worker',
    'street lighting': 'electrical_field_worker',
    'power': 'electrical_field_worker',
    'street light': 'electrical_field_worker',
    'electrical maintenance': 'electrical_field_worker',
    'power supply': 'electrical_field_worker',
    
    // UPDATED: Sanitation and Sewerage go to garbage workers, but waste goes to drainage
    'sanitation': 'garbage_field_worker',
    'garbage': 'garbage_field_worker',
    'cleaning': 'garbage_field_worker',
    'solid waste': 'garbage_field_worker',
    'waste management': 'garbage_field_worker',
    
    // UPDATED: Sewerage -> Garbage Department (as per requirements)
    'sewerage': 'garbage_field_worker',
    'sewer': 'garbage_field_worker',
    'sewage': 'garbage_field_worker',
    
    // NEW: Waste and Drainage go to drainage workers
    'waste': 'drainage_field_worker',
    'waste collection': 'drainage_field_worker',
    'drainage': 'drainage_field_worker',
    'drain': 'drainage_field_worker',
    'storm water': 'drainage_field_worker',
    'water drainage': 'drainage_field_worker',
    'drain cleaning': 'drainage_field_worker',
    
    // Water Department - Water Supply & Sewerage
    'water supply & sewerage': 'water_department_field_worker',
    'water supply': 'water_department_field_worker',
    'water': 'water_department_field_worker',
    'water distribution': 'water_department_field_worker',
    'pipeline': 'water_department_field_worker',
    'water pipe': 'water_department_field_worker',
    'water connection': 'water_department_field_worker',
    'water supply sewerage': 'water_department_field_worker',
  };

  /**
   * Normalize department name for consistent matching
   * Handles case variations and common aliases
   */
  private normalizeDepartmentName(department: string): string {
    if (!department) return '';
    return department.toLowerCase().trim();
  }

  /**
   * Map department to field worker group
   * Returns 'other_department_field_worker' for unknown departments
   */
  private mapDepartmentToFieldWorkerGroup(department: string): FieldWorkerGroup {
    const normalized = this.normalizeDepartmentName(department);
    
    // Direct mapping lookup
    if (this.departmentMapping[normalized]) {
      return this.departmentMapping[normalized];
    }
    
    // Partial matching for complex department names
    for (const [key, group] of Object.entries(this.departmentMapping)) {
      if (normalized.includes(key) || key.includes(normalized)) {
        return group;
      }
    }
    
    // Default to "Other" for unknown departments
    return 'other_department_field_worker';
  }

  /**
   * Convert Firestore document to Report interface
   */
  private mapFirestoreDocToReport(doc: any): Report {
    const data = doc.data();
    
    return {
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
        id: data.userId || data.user?.id || '',
        email: data.userEmail || data.user?.email || '',
      },
    };
  }

  /**
   * Map Firestore image data to ReportImage interface
   */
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
   * Fetch all reports from Firestore "reports" collection
   * Ensures no reports are missed or lost
   */
  async fetchAllReports(): Promise<Report[]> {
    try {
      console.log('🔄 ReportDistributionService - Fetching all reports from Firestore');
      
      const reportsCollection = collection(db, 'reports');
      const querySnapshot = await getDocs(reportsCollection);
      const reports: Report[] = [];
      let processedCount = 0;
      let errorCount = 0;
      
      querySnapshot.forEach((doc) => {
        try {
          const report = this.mapFirestoreDocToReport(doc);
          reports.push(report);
          processedCount++;
        } catch (docError) {
          console.error(`❌ Error processing report document ${doc.id}:`, docError);
          errorCount++;
        }
      });
      
      console.log(`✅ Successfully fetched ${reports.length} reports from Firestore`);
      console.log(`📊 Processing summary: ${processedCount} processed, ${errorCount} errors`);
      
      if (reports.length === 0) {
        console.warn('⚠️ No reports found in Firestore "reports" collection');
      }
      
      return reports;
    } catch (error) {
      console.error('❌ Error fetching reports from Firestore:', error);
      throw new Error(`Failed to fetch reports: ${error}`);
    }
  }

  /**
   * Distribute all reports to correct field worker groups
   * Main method that ensures every report is assigned correctly
   */
  async distributeReportsToFieldWorkers(): Promise<DistributionStats> {
    try {
      console.log('🚀 ReportDistributionService - Starting report distribution process');
      
      // Initialize statistics
      const stats: DistributionStats = {
        totalReports: 0,
        successfulAssignments: 0,
        failedAssignments: 0,
        assignmentsByGroup: {
          road_field_worker: 0,
          electrical_field_worker: 0,
          garbage_field_worker: 0,
          drainage_field_worker: 0,
          water_department_field_worker: 0,
          other_department_field_worker: 0,
        },
        departmentMapping: {},
        processingErrors: [],
        validationSummary: [],
      };

      // Fetch all reports
      const allReports = await this.fetchAllReports();
      stats.totalReports = allReports.length;
      
      if (allReports.length === 0) {
        stats.validationSummary.push('⚠️ No reports found in Firestore collection');
        return stats;
      }

      // Process each report
      const assignments: ReportAssignment[] = [];
      
      for (const report of allReports) {
        try {
          // Determine field worker group
          const fieldWorkerGroup = this.mapDepartmentToFieldWorkerGroup(report.department);
          const normalizedDept = this.normalizeDepartmentName(report.department);
          
          // Create assignment
          const assignment: ReportAssignment = {
            reportId: report.id,
            originalDepartment: report.department,
            normalizedDepartment: normalizedDept,
            assignedToGroup: fieldWorkerGroup,
            report: report,
            assignmentTimestamp: new Date(),
          };
          
          assignments.push(assignment);
          stats.successfulAssignments++;
          stats.assignmentsByGroup[fieldWorkerGroup]++;
          stats.departmentMapping[report.department] = fieldWorkerGroup;
          
          // Log assignment
          if (fieldWorkerGroup === 'other_department_field_worker') {
            console.log(`✅ Report ${report.id} assigned to Other field worker (unknown department: ${report.department})`);
          } else {
            const groupName = fieldWorkerGroup.replace('_', ' ').replace('field worker', 'field worker');
            console.log(`✅ Report ${report.id} assigned to ${groupName}`);
          }
          
        } catch (assignmentError) {
          const errorMsg = `Error assigning report ${report.id}: ${assignmentError}`;
          console.error(`❌ ${errorMsg}`);
          stats.processingErrors.push(errorMsg);
          stats.failedAssignments++;
        }
      }

      // Generate validation summary
      stats.validationSummary.push(`📊 Total reports processed: ${stats.totalReports}`);
      stats.validationSummary.push(`✅ Successful assignments: ${stats.successfulAssignments}`);
      stats.validationSummary.push(`❌ Failed assignments: ${stats.failedAssignments}`);
      stats.validationSummary.push('');
      stats.validationSummary.push('📋 Distribution by Field Worker Group:');
      
      Object.entries(stats.assignmentsByGroup).forEach(([group, count]) => {
        if (count > 0) {
          const groupName = group.replace(/_/g, ' ').replace('field worker', 'field worker');
          stats.validationSummary.push(`  - ${groupName}: ${count} reports`);
        }
      });

      // Log completion
      console.log('🎯 Report distribution completed successfully');
      console.log(`📊 Final Statistics: ${stats.successfulAssignments}/${stats.totalReports} reports assigned`);
      
      return stats;
      
    } catch (error) {
      console.error('❌ Critical error in report distribution:', error);
      throw new Error(`Report distribution failed: ${error}`);
    }
  }

  /**
   * Get reports assigned to a specific field worker group
   */
  async getReportsForFieldWorkerGroup(group: FieldWorkerGroup): Promise<Report[]> {
    try {
      console.log(`🔄 Getting reports for ${group}`);
      
      const allReports = await this.fetchAllReports();
      const groupReports: Report[] = [];
      
      for (const report of allReports) {
        const assignedGroup = this.mapDepartmentToFieldWorkerGroup(report.department);
        if (assignedGroup === group) {
          groupReports.push(report);
        }
      }
      
      console.log(`✅ Found ${groupReports.length} reports for ${group}`);
      return groupReports;
      
    } catch (error) {
      console.error(`❌ Error getting reports for ${group}:`, error);
      return [];
    }
  }

  /**
   * Validate that no reports are lost in distribution
   * Comprehensive validation method
   */
  async validateDistribution(): Promise<{
    isValid: boolean;
    totalReports: number;
    distributedReports: number;
    missingReports: string[];
    validationDetails: string[];
  }> {
    try {
      console.log('🔍 ReportDistributionService - Validating report distribution');
      
      const allReports = await this.fetchAllReports();
      const totalReports = allReports.length;
      let distributedReports = 0;
      const missingReports: string[] = [];
      const validationDetails: string[] = [];
      
      // Check each field worker group
      const groups: FieldWorkerGroup[] = [
        'road_field_worker',
        'electrical_field_worker',
        'garbage_field_worker',
        'drainage_field_worker',
        'water_department_field_worker',
        'other_department_field_worker'
      ];
      
      const allDistributedReports = new Set<string>();
      
      for (const group of groups) {
        const groupReports = await this.getReportsForFieldWorkerGroup(group);
        groupReports.forEach(report => allDistributedReports.add(report.id));
        distributedReports += groupReports.length;
        
        if (groupReports.length > 0) {
          validationDetails.push(`✅ ${group}: ${groupReports.length} reports`);
        }
      }
      
      // Check for missing reports
      for (const report of allReports) {
        if (!allDistributedReports.has(report.id)) {
          missingReports.push(report.id);
        }
      }
      
      const isValid = missingReports.length === 0 && distributedReports === totalReports;
      
      validationDetails.push('');
      validationDetails.push(`📊 Validation Summary:`);
      validationDetails.push(`  - Total reports in Firestore: ${totalReports}`);
      validationDetails.push(`  - Reports distributed: ${distributedReports}`);
      validationDetails.push(`  - Missing reports: ${missingReports.length}`);
      validationDetails.push(`  - Validation status: ${isValid ? '✅ PASSED' : '❌ FAILED'}`);
      
      if (missingReports.length > 0) {
        validationDetails.push(`  - Missing report IDs: ${missingReports.join(', ')}`);
      }
      
      console.log(isValid ? '✅ Distribution validation PASSED' : '❌ Distribution validation FAILED');
      
      return {
        isValid,
        totalReports,
        distributedReports,
        missingReports,
        validationDetails,
      };
      
    } catch (error) {
      console.error('❌ Error validating distribution:', error);
      return {
        isValid: false,
        totalReports: 0,
        distributedReports: 0,
        missingReports: [],
        validationDetails: [`❌ Validation error: ${error}`],
      };
    }
  }

  /**
   * Get comprehensive distribution overview
   * Provides detailed statistics and audit information
   */
  async getDistributionOverview(): Promise<{
    summary: DistributionStats;
    fieldWorkerQueues: Record<FieldWorkerGroup, Report[]>;
    auditTrail: string[];
  }> {
    try {
      console.log('📊 ReportDistributionService - Generating distribution overview');
      
      // Get distribution statistics
      const summary = await this.distributeReportsToFieldWorkers();
      
      // Get reports for each field worker group
      const fieldWorkerQueues: Record<FieldWorkerGroup, Report[]> = {
        road_field_worker: await this.getReportsForFieldWorkerGroup('road_field_worker'),
        electrical_field_worker: await this.getReportsForFieldWorkerGroup('electrical_field_worker'),
        garbage_field_worker: await this.getReportsForFieldWorkerGroup('garbage_field_worker'),
        drainage_field_worker: await this.getReportsForFieldWorkerGroup('drainage_field_worker'),
        water_department_field_worker: await this.getReportsForFieldWorkerGroup('water_department_field_worker'),
        other_department_field_worker: await this.getReportsForFieldWorkerGroup('other_department_field_worker'),
      };
      
      // Generate audit trail
      const auditTrail: string[] = [
        `🕐 Distribution Overview Generated: ${new Date().toISOString()}`,
        `📊 Total Reports Processed: ${summary.totalReports}`,
        `✅ Successful Assignments: ${summary.successfulAssignments}`,
        `❌ Failed Assignments: ${summary.failedAssignments}`,
        '',
        '📋 Field Worker Queue Status:',
      ];
      
      Object.entries(fieldWorkerQueues).forEach(([group, reports]) => {
        const groupName = group.replace(/_/g, ' ');
        auditTrail.push(`  - ${groupName}: ${reports.length} reports queued`);
      });
      
      if (summary.processingErrors.length > 0) {
        auditTrail.push('');
        auditTrail.push('⚠️ Processing Errors:');
        summary.processingErrors.forEach(error => auditTrail.push(`  - ${error}`));
      }
      
      console.log('✅ Distribution overview generated successfully');
      
      return {
        summary,
        fieldWorkerQueues,
        auditTrail,
      };
      
    } catch (error) {
      console.error('❌ Error generating distribution overview:', error);
      throw new Error(`Failed to generate distribution overview: ${error}`);
    }
  }
}

// Export singleton instance
export const reportDistributionService = new ReportDistributionService();
export default reportDistributionService;
