import firebaseService, { Report } from '../services/firebaseService';

/**
 * Test utility functions for the report system
 */
export class ReportTestUtils {
  
  /**
   * Test fetching all reports from Firestore
   */
  static async testGetAllReports(): Promise<void> {
    console.log('🧪 Testing getReports() method...');
    
    try {
      const reports = await firebaseService.getReports();
      console.log(`✅ Successfully fetched ${reports.length} reports`);
      
      if (reports.length > 0) {
        console.log('📋 Sample report structure:');
        console.log('- ID:', reports[0].id);
        console.log('- Category:', reports[0].category);
        console.log('- Department:', reports[0].department);
        console.log('- Status:', reports[0].status);
        console.log('- Severity:', reports[0].severity);
        console.log('- Images count:', reports[0].images.length);
        console.log('- Created at:', reports[0].createdAt);
      }
    } catch (error) {
      console.error('❌ Error testing getReports():', error);
    }
  }

  /**
   * Test fetching reports by department
   */
  static async testGetReportsByDepartment(department: string): Promise<void> {
    console.log(`🧪 Testing getReportsByDepartment("${department}")...`);
    
    try {
      const reports = await firebaseService.getReportsByDepartment(department);
      console.log(`✅ Successfully fetched ${reports.length} reports for ${department} department`);
      
      // Verify all reports belong to the requested department
      const wrongDepartmentReports = reports.filter(r => r.department !== department);
      if (wrongDepartmentReports.length > 0) {
        console.warn(`⚠️ Found ${wrongDepartmentReports.length} reports with wrong department!`);
      } else {
        console.log('✅ All reports correctly filtered by department');
      }
      
      if (reports.length > 0) {
        console.log('📊 Department report summary:');
        const statusCounts = reports.reduce((acc, report) => {
          acc[report.status] = (acc[report.status] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);
        
        Object.entries(statusCounts).forEach(([status, count]) => {
          console.log(`- ${status}: ${count} reports`);
        });
      }
    } catch (error) {
      console.error(`❌ Error testing getReportsByDepartment("${department}"):`, error);
    }
  }

  /**
   * Test multiple departments to ensure proper filtering
   */
  static async testMultipleDepartments(): Promise<void> {
    console.log('🧪 Testing multiple department filters...');
    
    const departments = ['Sanitation', 'Drainage', 'Water', 'Electrical', 'Road'];
    
    for (const dept of departments) {
      await this.testGetReportsByDepartment(dept);
      console.log('---');
    }
  }

  /**
   * Test report distribution validation
   */
  static async testReportDistribution(): Promise<void> {
    console.log('🧪 Testing report distribution validation...');
    
    try {
      const validation = await firebaseService.validateReportDistribution();
      
      console.log('📊 Distribution validation results:');
      validation.validationSummary.forEach(line => console.log(line));
      
      if (validation.unassignedReports > 0) {
        console.warn(`⚠️ Found ${validation.unassignedReports} unassigned reports that need attention`);
      }
      
      console.log('✅ Report distribution validation completed');
    } catch (error) {
      console.error('❌ Error testing report distribution:', error);
    }
  }

  /**
   * Test department access verification
   */
  static async testDepartmentAccess(): Promise<void> {
    console.log('🧪 Testing department access verification...');
    
    try {
      const isValid = await firebaseService.verifyDepartmentAccess();
      
      if (isValid) {
        console.log('✅ All departments have correct access to their reports');
      } else {
        console.error('❌ Some departments have report access issues - requires investigation');
      }
    } catch (error) {
      console.error('❌ Error testing department access:', error);
    }
  }

  /**
   * Comprehensive test of all report functionality
   */
  static async runAllTests(): Promise<void> {
    console.log('🚀 Starting comprehensive report system tests...\n');
    
    // Test 1: Get all reports
    await this.testGetAllReports();
    console.log('\n---\n');
    
    // Test 2: Validate report distribution
    await this.testReportDistribution();
    console.log('\n---\n');
    
    // Test 3: Verify department access
    await this.testDepartmentAccess();
    console.log('\n---\n');
    
    // Test 4: Test department filtering
    await this.testGetReportsByDepartment('Sanitation');
    console.log('\n---\n');
    
    // Test 5: Test multiple departments
    await this.testMultipleDepartments();
    
    console.log('✅ All report system tests completed!');
  }

  /**
   * Validate report data structure
   */
  static validateReportStructure(report: Report): boolean {
    const requiredFields = [
      'id', 'category', 'createdAt', 'department', 'description', 
      'district', 'images', 'location', 'priority', 'severity', 
      'status', 'tags', 'updatedAt', 'user'
    ];
    
    for (const field of requiredFields) {
      if (!(field in report)) {
        console.error(`❌ Missing required field: ${field}`);
        return false;
      }
    }
    
    // Validate location structure
    if (!report.location.address || typeof report.location.latitude !== 'number' || typeof report.location.longitude !== 'number') {
      console.error('❌ Invalid location structure');
      return false;
    }
    
    // Validate user structure
    if (!report.user.id || !report.user.email) {
      console.error('❌ Invalid user structure');
      return false;
    }
    
    // Validate arrays
    if (!Array.isArray(report.images) || !Array.isArray(report.tags)) {
      console.error('❌ Images or tags should be arrays');
      return false;
    }
    
    console.log('✅ Report structure is valid');
    return true;
  }
}

/**
 * Quick test function that can be called from anywhere
 */
export const testReportSystem = async () => {
  await ReportTestUtils.runAllTests();
};

/**
 * Test specific department (useful for field workers)
 */
export const testFieldWorkerReports = async (department: string) => {
  console.log(`🧪 Testing field worker reports for ${department} department...`);
  await ReportTestUtils.testGetReportsByDepartment(department);
};

/**
 * Validate that all reports are properly distributed to departments
 */
export const validateCompleteReportDistribution = async () => {
  console.log('🔍 Validating complete report distribution...');
  
  try {
    // Step 1: Get distribution overview
    const validation = await firebaseService.validateReportDistribution();
    console.log('📊 Distribution Overview:');
    validation.validationSummary.forEach(line => console.log(line));
    
    // Step 2: Verify each department can access its reports
    const accessValid = await firebaseService.verifyDepartmentAccess();
    
    // Step 3: Summary
    if (accessValid && validation.unassignedReports === 0) {
      console.log('✅ VALIDATION PASSED: All reports are properly distributed and accessible');
      return true;
    } else {
      console.error('❌ VALIDATION FAILED: Issues found in report distribution');
      if (validation.unassignedReports > 0) {
        console.error(`   - ${validation.unassignedReports} reports have no department assignment`);
      }
      if (!accessValid) {
        console.error('   - Some departments cannot access their assigned reports');
      }
      return false;
    }
  } catch (error) {
    console.error('❌ Error during validation:', error);
    return false;
  }
};

/**
 * Test all known department variations to ensure proper mapping
 */
export const testDepartmentVariations = async () => {
  console.log('🧪 Testing department name variations...');
  
  const variations = [
    'Sanitation', 'sanitation', 'SANITATION', 'waste', 'garbage',
    'Drainage', 'drainage', 'DRAINAGE', 'sewage', 'sewer',
    'Water', 'water', 'WATER',
    'Roads', 'roads', 'ROADS', 'road', 'Road',
    'Electrical', 'electrical', 'ELECTRICAL', 'electric', 'electricity'
  ];
  
  for (const variation of variations) {
    console.log(`Testing variation: "${variation}"`);
    const reports = await firebaseService.getReportsByDepartment(variation);
    console.log(`  → Found ${reports.length} reports`);
  }
  
  console.log('✅ Department variation testing completed');
};
