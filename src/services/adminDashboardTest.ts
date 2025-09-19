import adminDashboardService from './adminDashboardService';
import { firebaseService } from './firebaseService';

/**
 * Admin Dashboard Test Suite
 * 
 * Tests the routing fix to ensure reports with "department": "Roads" 
 * appear correctly in the Road admin dashboard.
 */
class AdminDashboardTestSuite {

  /**
   * Main test to verify admin dashboard routing
   */
  async testAdminDashboardRouting(): Promise<{
    success: boolean;
    results: any;
    issues: string[];
  }> {
    console.log('🧪 TESTING ADMIN DASHBOARD ROUTING');
    console.log('=' .repeat(50));
    
    const issues: string[] = [];
    let success = true;
    
    try {
      // Step 1: Debug actual Firestore data
      console.log('📊 STEP 1: Checking actual Firestore data');
      console.log('-'.repeat(30));
      
      const debug = await adminDashboardService.debugDepartmentValues();
      console.log(`Found ${debug.uniqueDepartments.length} unique departments:`);
      debug.uniqueDepartments.forEach(dept => {
        const count = debug.departmentCounts[dept];
        console.log(`  - "${dept}": ${count} reports`);
      });
      
      // Check if we have Roads reports
      const roadsCount = debug.departmentCounts['Roads'] || 0;
      console.log(`\n🔍 Reports with "department": "Roads": ${roadsCount}`);
      
      if (roadsCount === 0) {
        issues.push('No reports found with "department": "Roads" in Firestore');
        console.log('⚠️ No Roads reports found in Firestore');
      } else {
        console.log(`✅ Found ${roadsCount} Roads reports in Firestore`);
      }
      
      // Step 2: Test admin dashboard routing
      console.log('\n📊 STEP 2: Testing admin dashboard routing');
      console.log('-'.repeat(30));
      
      const routing = await adminDashboardService.getAllReportsWithRouting();
      console.log(`Total reports fetched: ${routing.allReports.length}`);
      console.log(`Roads admin reports: ${routing.routedReports.roads.length}`);
      console.log(`Electrical admin reports: ${routing.routedReports.electrical.length}`);
      console.log(`Sanitation admin reports: ${routing.routedReports.sanitation.length}`);
      console.log(`Water admin reports: ${routing.routedReports.water.length}`);
      console.log(`Other admin reports: ${routing.routedReports.other.length}`);
      
      // Verify Roads reports are routed correctly
      if (roadsCount > 0 && routing.routedReports.roads.length === 0) {
        issues.push(`Found ${roadsCount} Roads reports in Firestore but 0 routed to Roads admin`);
        success = false;
      } else if (routing.routedReports.roads.length > 0) {
        console.log(`✅ Successfully routed ${routing.routedReports.roads.length} reports to Roads admin`);
        
        // Show sample Roads reports
        routing.routedReports.roads.slice(0, 3).forEach(report => {
          console.log(`  📋 ${report.id}: "${report.category}" (dept: "${report.department}")`);
        });
      }
      
      // Step 3: Test FirebaseService integration
      console.log('\n📊 STEP 3: Testing FirebaseService integration');
      console.log('-'.repeat(30));
      
      const roadReportsViaFirebase = await firebaseService.getReportsByDepartment('Roads');
      console.log(`FirebaseService.getReportsByDepartment('Roads'): ${roadReportsViaFirebase.length} reports`);
      
      if (roadsCount > 0 && roadReportsViaFirebase.length === 0) {
        issues.push('FirebaseService.getReportsByDepartment("Roads") returned 0 reports despite Roads data in Firestore');
        success = false;
      } else if (roadReportsViaFirebase.length > 0) {
        console.log(`✅ FirebaseService correctly returned ${roadReportsViaFirebase.length} Roads reports`);
      }
      
      // Step 4: Test field worker integration
      console.log('\n📊 STEP 4: Testing field worker integration');
      console.log('-'.repeat(30));
      
      const roadFieldWorkerReports = await firebaseService.getReportsForFieldWorkerGroup('road');
      console.log(`Road field workers: ${roadFieldWorkerReports.length} reports`);
      
      // Step 5: Validation
      console.log('\n📊 STEP 5: Running validation');
      console.log('-'.repeat(30));
      
      const validation = await adminDashboardService.validateReportRouting();
      console.log(`Validation result: ${validation.isValid ? '✅ PASSED' : '❌ FAILED'}`);
      console.log(`Total reports: ${validation.totalReports}`);
      console.log(`Routed reports: ${validation.routedReports}`);
      
      if (!validation.isValid) {
        issues.push('Report routing validation failed');
        success = false;
      }
      
      // Final Results
      console.log('\n🎯 TEST RESULTS');
      console.log('=' .repeat(30));
      console.log(`Overall Status: ${success ? '✅ SUCCESS' : '❌ FAILED'}`);
      console.log(`Issues Found: ${issues.length}`);
      
      if (issues.length > 0) {
        console.log('\n⚠️ Issues:');
        issues.forEach(issue => console.log(`  - ${issue}`));
      }
      
      return {
        success,
        results: {
          firestoreData: debug,
          routing: routing,
          firebaseServiceResults: roadReportsViaFirebase.length,
          fieldWorkerResults: roadFieldWorkerReports.length,
          validation: validation,
        },
        issues,
      };
      
    } catch (error) {
      console.error('❌ Test failed with error:', error);
      return {
        success: false,
        results: null,
        issues: [`Test execution error: ${error}`],
      };
    }
  }

  /**
   * Quick diagnostic to check why Roads admin might be empty
   */
  async diagnoseRoadsAdminIssue(): Promise<void> {
    console.log('🔍 DIAGNOSING ROADS ADMIN ISSUE');
    console.log('=' .repeat(40));
    
    try {
      // Check raw Firestore data
      console.log('1. Checking raw Firestore data...');
      const debug = await adminDashboardService.debugDepartmentValues();
      
      console.log('\n📊 All departments in Firestore:');
      Object.entries(debug.departmentCounts).forEach(([dept, count]) => {
        console.log(`  "${dept}": ${count} reports`);
      });
      
      console.log('\n📋 Sample reports:');
      debug.sampleReports.forEach(report => {
        console.log(`  ID: ${report.id}, Department: "${report.department}", Category: "${report.category}"`);
      });
      
      // Check if Roads reports exist
      const roadsVariations = ['Roads', 'roads', 'Road', 'road', 'ROADS', 'ROAD'];
      let totalRoadsReports = 0;
      
      console.log('\n🔍 Checking for Roads variations:');
      roadsVariations.forEach(variation => {
        const count = debug.departmentCounts[variation] || 0;
        if (count > 0) {
          console.log(`  ✅ "${variation}": ${count} reports`);
          totalRoadsReports += count;
        } else {
          console.log(`  ❌ "${variation}": 0 reports`);
        }
      });
      
      console.log(`\n📊 Total Roads-related reports: ${totalRoadsReports}`);
      
      if (totalRoadsReports === 0) {
        console.log('\n⚠️ ISSUE IDENTIFIED: No Roads reports found in Firestore');
        console.log('Possible causes:');
        console.log('  1. No reports have been created with Roads department');
        console.log('  2. Reports exist but with different department names');
        console.log('  3. Database connection or query issues');
      } else {
        console.log('\n✅ Roads reports exist in Firestore');
        console.log('Testing routing logic...');
        
        // Test routing
        const routing = await adminDashboardService.getAllReportsWithRouting();
        console.log(`\n📊 Routing results:`);
        console.log(`  Roads admin: ${routing.routedReports.roads.length} reports`);
        
        if (routing.routedReports.roads.length === 0) {
          console.log('\n❌ ISSUE IDENTIFIED: Reports exist but not routed to Roads admin');
          console.log('This indicates a routing logic problem');
        } else {
          console.log('\n✅ Reports successfully routed to Roads admin');
        }
      }
      
    } catch (error) {
      console.error('❌ Diagnostic failed:', error);
    }
  }

  /**
   * Test specific department routing
   */
  async testSpecificDepartment(department: string): Promise<void> {
    console.log(`🧪 TESTING ${department.toUpperCase()} DEPARTMENT ROUTING`);
    console.log('=' .repeat(50));
    
    try {
      // Method 1: Direct admin dashboard service
      const adminType = this.mapDepartmentToAdminType(department);
      const adminReports = await adminDashboardService.getReportsForAdmin(adminType);
      console.log(`Admin Dashboard Service: ${adminReports.length} reports`);
      
      // Method 2: FirebaseService
      const firebaseReports = await firebaseService.getReportsByDepartment(department);
      console.log(`Firebase Service: ${firebaseReports.length} reports`);
      
      // Method 3: Field workers
      const fieldWorkerGroup = this.mapDepartmentToFieldWorkerGroup(department);
      const fieldWorkerReports = await firebaseService.getReportsForFieldWorkerGroup(fieldWorkerGroup);
      console.log(`Field Workers: ${fieldWorkerReports.length} reports`);
      
      // Show sample reports
      if (adminReports.length > 0) {
        console.log('\n📋 Sample reports:');
        adminReports.slice(0, 3).forEach(report => {
          console.log(`  ${report.id}: "${report.category}" (dept: "${report.department}")`);
        });
      }
      
      // Check consistency
      if (adminReports.length !== firebaseReports.length) {
        console.log(`⚠️ Inconsistency: Admin service (${adminReports.length}) vs Firebase service (${firebaseReports.length})`);
      } else {
        console.log(`✅ Consistent results across services`);
      }
      
    } catch (error) {
      console.error(`❌ Error testing ${department}:`, error);
    }
  }

  private mapDepartmentToAdminType(department: string): 'roads' | 'electrical' | 'sanitation' | 'water' | 'other' {
    const dept = department.toLowerCase();
    if (dept.includes('road')) return 'roads';
    if (dept.includes('electric')) return 'electrical';
    if (dept.includes('sanitation') || dept.includes('garbage') || dept.includes('sewerage')) return 'sanitation';
    if (dept.includes('water')) return 'water';
    return 'other';
  }

  private mapDepartmentToFieldWorkerGroup(department: string): 'road' | 'electrical' | 'garbage' | 'water' | 'other' {
    const dept = department.toLowerCase();
    if (dept.includes('road')) return 'road';
    if (dept.includes('electric')) return 'electrical';
    if (dept.includes('sanitation') || dept.includes('garbage') || dept.includes('sewerage')) return 'garbage';
    if (dept.includes('water')) return 'water';
    return 'other';
  }
}

// Export singleton instance
export const adminDashboardTestSuite = new AdminDashboardTestSuite();
export default adminDashboardTestSuite;
