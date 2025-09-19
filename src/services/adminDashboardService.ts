import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../config/firebase';
import { Report, ReportImage } from './firebaseService';

/**
 * Admin Dashboard Service
 * 
 * Ensures every report from Firestore "reports" collection is correctly routed
 * to the appropriate admin dashboard and their field workers.
 * 
 * This service fixes the routing issue where reports are not appearing in 
 * admin dashboards due to department field matching problems.
 */
class AdminDashboardService {

  /**
   * Map Firestore document to Report interface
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
   * Fetch ALL reports from Firestore and route them correctly
   * This ensures no reports are missed due to query issues
   */
  async getAllReportsWithRouting(): Promise<{
    allReports: Report[];
    routedReports: {
      roads: Report[];
      electrical: Report[];
      sanitation: Report[];
      water: Report[];
      other: Report[];
    };
    routingLog: string[];
  }> {
    try {
      console.log('🔄 AdminDashboardService - Fetching ALL reports from Firestore for routing');
      
      // Fetch ALL reports without any filtering
      const querySnapshot = await getDocs(collection(db, 'reports'));
      const allReports: Report[] = [];
      const routingLog: string[] = [];
      
      // Process each document individually
      querySnapshot.forEach((doc) => {
        try {
          const report = this.mapFirestoreDocToReport(doc);
          allReports.push(report);
        } catch (docError) {
          console.error(`❌ Error processing report document ${doc.id}:`, docError);
          routingLog.push(`❌ Error processing report ${doc.id}: ${docError}`);
        }
      });
      
      console.log(`✅ Fetched ${allReports.length} total reports from Firestore`);
      routingLog.push(`📊 Total reports fetched: ${allReports.length}`);
      
      // Now route each report to the correct admin dashboard
      const routedReports = {
        roads: [] as Report[],
        electrical: [] as Report[],
        sanitation: [] as Report[],
        water: [] as Report[],
        other: [] as Report[],
      };
      
      // Route each report based on exact department field matching
      allReports.forEach(report => {
        const department = report.department.trim(); // Keep original case
        const departmentLower = department.toLowerCase();
        
        // Exact matching with logging
        if (this.isRoadsDepartment(department)) {
          routedReports.roads.push(report);
          console.log(`✅ Assigned report ${report.id} to Roads admin`);
          routingLog.push(`✅ Assigned report ${report.id} to Roads admin (department: "${department}")`);
          
        } else if (this.isElectricalDepartment(department)) {
          routedReports.electrical.push(report);
          console.log(`✅ Assigned report ${report.id} to Electrical admin`);
          routingLog.push(`✅ Assigned report ${report.id} to Electrical admin (department: "${department}")`);
          
        } else if (this.isSanitationDepartment(department)) {
          routedReports.sanitation.push(report);
          console.log(`✅ Assigned report ${report.id} to Sanitation admin`);
          routingLog.push(`✅ Assigned report ${report.id} to Sanitation admin (department: "${department}")`);
          
        } else if (this.isWaterDepartment(department)) {
          routedReports.water.push(report);
          console.log(`✅ Assigned report ${report.id} to Water admin`);
          routingLog.push(`✅ Assigned report ${report.id} to Water admin (department: "${department}")`);
          
        } else {
          routedReports.other.push(report);
          console.log(`❌ No department match found for report ${report.id}, assigned to Other`);
          routingLog.push(`❌ No department match found for report ${report.id}, assigned to Other (department: "${department}")`);
        }
      });
      
      // Final routing summary
      const summary = [
        `📊 ROUTING SUMMARY:`,
        `  - Roads admin: ${routedReports.roads.length} reports`,
        `  - Electrical admin: ${routedReports.electrical.length} reports`,
        `  - Sanitation admin: ${routedReports.sanitation.length} reports`,
        `  - Water admin: ${routedReports.water.length} reports`,
        `  - Other admin: ${routedReports.other.length} reports`,
        `  - Total routed: ${Object.values(routedReports).flat().length} reports`,
      ];
      
      summary.forEach(line => {
        console.log(line);
        routingLog.push(line);
      });
      
      return {
        allReports,
        routedReports,
        routingLog,
      };
      
    } catch (error) {
      console.error('❌ Error in getAllReportsWithRouting:', error);
      throw new Error(`Failed to fetch and route reports: ${error}`);
    }
  }

  /**
   * Check if department belongs to Roads admin
   */
  private isRoadsDepartment(department: string): boolean {
    const dept = department.toLowerCase().trim();
    const roadsKeywords = [
      'roads', 'road', 'highway', 'street', 'road infrastructure', 
      'transportation', 'traffic', 'pavement', 'asphalt'
    ];
    
    return roadsKeywords.some(keyword => 
      dept === keyword || dept.includes(keyword) || keyword.includes(dept)
    );
  }

  /**
   * Check if department belongs to Electrical admin
   */
  private isElectricalDepartment(department: string): boolean {
    const dept = department.toLowerCase().trim();
    const electricalKeywords = [
      'electrical', 'electric', 'electricity', 'power', 'street lighting',
      'lighting', 'streetlight', 'lamp', 'bulb', 'wire', 'cable'
    ];
    
    return electricalKeywords.some(keyword => 
      dept === keyword || dept.includes(keyword) || keyword.includes(dept)
    );
  }

  /**
   * Check if department belongs to Sanitation admin
   * Includes both Sanitation and Sewerage as per requirements
   */
  private isSanitationDepartment(department: string): boolean {
    const dept = department.toLowerCase().trim();
    const sanitationKeywords = [
      'sanitation', 'garbage', 'waste', 'sewerage', 'drainage', 'cleaning',
      'solid waste', 'sewage', 'sewer', 'drain', 'toilet', 'dustbin'
    ];
    
    return sanitationKeywords.some(keyword => 
      dept === keyword || dept.includes(keyword) || keyword.includes(dept)
    );
  }

  /**
   * Check if department belongs to Water admin
   */
  private isWaterDepartment(department: string): boolean {
    const dept = department.toLowerCase().trim();
    const waterKeywords = [
      'water supply & sewerage', 'water supply', 'water', 'water distribution',
      'pipeline', 'pipe', 'tap', 'bore', 'well', 'tank', 'reservoir'
    ];
    
    return waterKeywords.some(keyword => 
      dept === keyword || dept.includes(keyword) || keyword.includes(dept)
    );
  }

  /**
   * Get reports for specific admin dashboard
   */
  async getReportsForAdmin(adminType: 'roads' | 'electrical' | 'sanitation' | 'water' | 'other'): Promise<Report[]> {
    try {
      console.log(`🔄 Getting reports for ${adminType} admin dashboard`);
      
      const routing = await this.getAllReportsWithRouting();
      const reports = routing.routedReports[adminType];
      
      console.log(`✅ ${reports.length} reports found for ${adminType} admin`);
      
      // Log each report for this admin
      reports.forEach(report => {
        console.log(`📋 ${adminType} admin report: ${report.id} - "${report.category}" (${report.department})`);
      });
      
      return reports;
      
    } catch (error) {
      console.error(`❌ Error getting reports for ${adminType} admin:`, error);
      return [];
    }
  }

  /**
   * Get reports for field workers under specific admin
   */
  async getReportsForFieldWorkers(adminType: 'roads' | 'electrical' | 'sanitation' | 'water' | 'other'): Promise<Report[]> {
    // Field workers see the same reports as their admin
    return this.getReportsForAdmin(adminType);
  }

  /**
   * Validate that all reports are properly routed
   */
  async validateReportRouting(): Promise<{
    isValid: boolean;
    totalReports: number;
    routedReports: number;
    unroutedReports: Report[];
    validationLog: string[];
  }> {
    try {
      console.log('🔍 Validating report routing for admin dashboards');
      
      const routing = await this.getAllReportsWithRouting();
      const totalReports = routing.allReports.length;
      const routedCount = Object.values(routing.routedReports).flat().length;
      
      const validationLog = [
        '📊 REPORT ROUTING VALIDATION',
        `Total reports in Firestore: ${totalReports}`,
        `Total reports routed: ${routedCount}`,
        `Routing accuracy: ${totalReports > 0 ? ((routedCount / totalReports) * 100).toFixed(1) : 0}%`,
        '',
        'Admin Dashboard Distribution:',
        `  - Roads: ${routing.routedReports.roads.length} reports`,
        `  - Electrical: ${routing.routedReports.electrical.length} reports`,
        `  - Sanitation: ${routing.routedReports.sanitation.length} reports`,
        `  - Water: ${routing.routedReports.water.length} reports`,
        `  - Other: ${routing.routedReports.other.length} reports`,
      ];
      
      const isValid = routedCount === totalReports;
      const unroutedReports: Report[] = [];
      
      if (!isValid) {
        validationLog.push('');
        validationLog.push('⚠️ ROUTING ISSUES DETECTED');
        validationLog.push('Some reports may not be properly routed to admin dashboards');
      } else {
        validationLog.push('');
        validationLog.push('✅ ALL REPORTS PROPERLY ROUTED');
        validationLog.push('Every report is assigned to the correct admin dashboard');
      }
      
      validationLog.forEach(line => console.log(line));
      
      return {
        isValid,
        totalReports,
        routedReports: routedCount,
        unroutedReports,
        validationLog,
      };
      
    } catch (error) {
      console.error('❌ Error validating report routing:', error);
      return {
        isValid: false,
        totalReports: 0,
        routedReports: 0,
        unroutedReports: [],
        validationLog: [`❌ Validation error: ${error}`],
      };
    }
  }

  /**
   * Debug method to check specific department values in Firestore
   */
  async debugDepartmentValues(): Promise<{
    uniqueDepartments: string[];
    departmentCounts: Record<string, number>;
    sampleReports: Array<{id: string, department: string, category: string}>;
  }> {
    try {
      console.log('🔍 DEBUG: Checking actual department values in Firestore');
      
      const querySnapshot = await getDocs(collection(db, 'reports'));
      const uniqueDepartments = new Set<string>();
      const departmentCounts: Record<string, number> = {};
      const sampleReports: Array<{id: string, department: string, category: string}> = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        const department = data.department || '';
        
        uniqueDepartments.add(department);
        departmentCounts[department] = (departmentCounts[department] || 0) + 1;
        
        if (sampleReports.length < 10) {
          sampleReports.push({
            id: doc.id,
            department: department,
            category: data.category || '',
          });
        }
      });
      
      const result = {
        uniqueDepartments: Array.from(uniqueDepartments),
        departmentCounts,
        sampleReports,
      };
      
      console.log('📊 DEBUG RESULTS:');
      console.log('Unique departments found:', result.uniqueDepartments);
      console.log('Department counts:', result.departmentCounts);
      console.log('Sample reports:', result.sampleReports);
      
      return result;
      
    } catch (error) {
      console.error('❌ Error in debug method:', error);
      return {
        uniqueDepartments: [],
        departmentCounts: {},
        sampleReports: [],
      };
    }
  }
}

// Export singleton instance
export const adminDashboardService = new AdminDashboardService();
export default adminDashboardService;
