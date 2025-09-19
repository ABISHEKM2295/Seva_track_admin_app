/**
 * Data Fetch Test and Diagnostic Tool
 * 
 * Helps diagnose why data is not being fetched from Firestore
 * and tests the priority field fix
 */

import { firebaseService } from './firebaseService';
import firestoreConnectionDiagnostic from './firestoreConnectionDiagnostic';
import adminDashboardService from './adminDashboardService';

/**
 * Data Fetch Test Suite
 */
class DataFetchTestSuite {

  /**
   * Run comprehensive data fetch test
   */
  async runCompleteDataFetchTest(): Promise<{
    connectionStatus: boolean;
    dataFetchResults: any;
    priorityTestResults: any;
    recommendations: string[];
  }> {
    console.log('🧪 COMPREHENSIVE DATA FETCH TEST');
    console.log('=' .repeat(50));
    
    const recommendations: string[] = [];

    // Step 1: Test Firestore Connection
    console.log('📊 Step 1: Testing Firestore Connection');
    console.log('-'.repeat(30));
    
    const connectionStatus = await firestoreConnectionDiagnostic.quickConnectionTest();
    
    if (!connectionStatus) {
      recommendations.push('Fix Firestore connection first - see FIRESTORE_CONNECTION_FIX.md');
      recommendations.push('Ensure internet connection is stable');
      recommendations.push('Check Firebase project configuration');
    }

    // Step 2: Test Data Fetching
    console.log('\n📊 Step 2: Testing Data Fetching');
    console.log('-'.repeat(30));
    
    const dataFetchResults = await this.testDataFetching();
    
    if (dataFetchResults.totalIssues === 0) {
      recommendations.push('Add test data to Firestore "reports" collection');
      recommendations.push('Check Firestore security rules allow read access');
      recommendations.push('Verify collections exist in Firebase console');
    }

    // Step 3: Test Priority Field Handling
    console.log('\n📊 Step 3: Testing Priority Field Handling');
    console.log('-'.repeat(30));
    
    const priorityTestResults = await this.testPriorityFieldHandling();

    // Step 4: Generate Recommendations
    if (dataFetchResults.totalIssues === 0 && connectionStatus) {
      recommendations.push('Connection works but no data found - check Firestore collections');
    }

    return {
      connectionStatus,
      dataFetchResults,
      priorityTestResults,
      recommendations,
    };
  }

  /**
   * Test data fetching from various sources
   */
  private async testDataFetching(): Promise<any> {
    const results = {
      totalIssues: 0,
      departmentResults: {} as Record<string, number>,
      adminDashboardResults: {} as Record<string, number>,
      fieldWorkerResults: {} as Record<string, number>,
      errors: [] as string[],
    };

    try {
      // Test 1: Basic Issues Fetch
      console.log('🔄 Testing basic issues fetch...');
      const allIssues = await firebaseService.getIssues();
      results.totalIssues = allIssues.length;
      console.log(`✅ Total issues: ${allIssues.length}`);

      if (allIssues.length > 0) {
        // Show sample issue structure
        const sampleIssue = allIssues[0];
        console.log('📋 Sample issue structure:');
        console.log(`  ID: ${sampleIssue.id}`);
        console.log(`  Title: ${sampleIssue.title}`);
        console.log(`  Category: ${sampleIssue.category}`);
        console.log(`  Department: ${sampleIssue.department}`);
        console.log(`  Priority: ${sampleIssue.priority} (${typeof sampleIssue.priority})`);
        console.log(`  Status: ${sampleIssue.status}`);
      }

      // Test 2: Department-specific fetches
      console.log('\n🔄 Testing department-specific fetches...');
      const departments = ['Roads', 'Electrical', 'Sanitation', 'Water'];
      
      for (const department of departments) {
        try {
          const deptIssues = await firebaseService.getIssues({ department });
          results.departmentResults[department] = deptIssues.length;
          console.log(`  ${department}: ${deptIssues.length} issues`);
        } catch (error: any) {
          results.errors.push(`Department ${department}: ${error.message}`);
        }
      }

      // Test 3: Admin Dashboard
      console.log('\n🔄 Testing admin dashboard...');
      const adminTypes = ['roads', 'electrical', 'sanitation', 'water', 'other'] as const;
      
      for (const adminType of adminTypes) {
        try {
          const adminReports = await adminDashboardService.getReportsForAdmin(adminType);
          results.adminDashboardResults[adminType] = adminReports.length;
          console.log(`  ${adminType} admin: ${adminReports.length} reports`);
        } catch (error: any) {
          results.errors.push(`Admin ${adminType}: ${error.message}`);
        }
      }

      // Test 4: Field Workers
      console.log('\n🔄 Testing field worker reports...');
      const fieldWorkerGroups = ['road', 'electrical', 'garbage', 'water', 'other'] as const;
      
      for (const group of fieldWorkerGroups) {
        try {
          const fieldWorkerReports = await firebaseService.getReportsForFieldWorkerGroup(group);
          results.fieldWorkerResults[group] = fieldWorkerReports.length;
          console.log(`  ${group} field workers: ${fieldWorkerReports.length} reports`);
        } catch (error: any) {
          results.errors.push(`Field worker ${group}: ${error.message}`);
        }
      }

    } catch (error: any) {
      console.error('❌ Data fetch test error:', error);
      results.errors.push(`Overall test error: ${error.message}`);
    }

    return results;
  }

  /**
   * Test priority field handling to prevent .toUpperCase() errors
   */
  private async testPriorityFieldHandling(): Promise<any> {
    const results = {
      priorityTestsPassed: 0,
      priorityTestsFailed: 0,
      priorityExamples: [] as any[],
      errors: [] as string[],
    };

    try {
      console.log('🔄 Testing priority field normalization...');

      // Test different priority formats
      const testPriorities = [
        { input: 'low', expected: 'low' },
        { input: 'medium', expected: 'medium' },
        { input: 'high', expected: 'high' },
        { input: 'URGENT', expected: 'high' },
        { input: 1, expected: 'low' },
        { input: 2, expected: 'medium' },
        { input: 3, expected: 'high' },
        { input: 4, expected: 'high' },
        { input: null, expected: 'medium' },
        { input: undefined, expected: 'medium' },
        { input: 'invalid', expected: 'medium' },
      ];

      // Access the private method through reflection for testing
      const firebaseServiceInstance = firebaseService as any;
      
      for (const test of testPriorities) {
        try {
          const result = firebaseServiceInstance.normalizePriority(test.input);
          
          if (result === test.expected) {
            results.priorityTestsPassed++;
            console.log(`✅ Priority ${JSON.stringify(test.input)} → "${result}"`);
          } else {
            results.priorityTestsFailed++;
            console.log(`❌ Priority ${JSON.stringify(test.input)} → "${result}" (expected "${test.expected}")`);
          }
          
          results.priorityExamples.push({
            input: test.input,
            output: result,
            expected: test.expected,
            passed: result === test.expected,
          });
          
        } catch (error: any) {
          results.priorityTestsFailed++;
          results.errors.push(`Priority test error for ${JSON.stringify(test.input)}: ${error.message}`);
        }
      }

      // Test with real data if available
      const realIssues = await firebaseService.getIssues();
      if (realIssues.length > 0) {
        console.log('\n🔄 Testing priority fields in real data...');
        
        realIssues.slice(0, 5).forEach((issue, index) => {
          console.log(`Issue ${index + 1}: priority = "${issue.priority}" (${typeof issue.priority})`);
          
          // Test that .toUpperCase() works
          try {
            const upperPriority = issue.priority.toUpperCase();
            console.log(`  ✅ .toUpperCase() works: "${upperPriority}"`);
          } catch (error: any) {
            console.log(`  ❌ .toUpperCase() failed: ${error.message}`);
            results.errors.push(`Real data priority error: ${error.message}`);
          }
        });
      }

    } catch (error: any) {
      console.error('❌ Priority test error:', error);
      results.errors.push(`Priority test execution error: ${error.message}`);
    }

    console.log(`\n📊 Priority Tests: ${results.priorityTestsPassed} passed, ${results.priorityTestsFailed} failed`);

    return results;
  }

  /**
   * Quick test to check if the priority error is fixed
   */
  async quickPriorityErrorTest(): Promise<boolean> {
    console.log('⚡ QUICK PRIORITY ERROR TEST');
    console.log('-'.repeat(30));

    try {
      const issues = await firebaseService.getIssues();
      
      if (issues.length === 0) {
        console.log('ℹ️ No issues found to test priority field');
        return true; // No data to test, but no error either
      }

      // Test .toUpperCase() on all priority fields
      let errorCount = 0;
      
      issues.forEach((issue, index) => {
        try {
          const upperPriority = issue.priority.toUpperCase();
          console.log(`Issue ${index + 1}: priority "${issue.priority}" → "${upperPriority}" ✅`);
        } catch (error: any) {
          console.log(`Issue ${index + 1}: priority error - ${error.message} ❌`);
          errorCount++;
        }
      });

      const success = errorCount === 0;
      console.log(`\n${success ? '✅' : '❌'} Priority test result: ${errorCount} errors out of ${issues.length} issues`);
      
      return success;

    } catch (error: any) {
      console.error('❌ Quick priority test failed:', error);
      return false;
    }
  }

  /**
   * Generate troubleshooting guide based on test results
   */
  generateTroubleshootingGuide(testResults: any): string[] {
    const guide = [
      '🔧 DATA FETCH TROUBLESHOOTING GUIDE',
      '=' .repeat(40),
      '',
    ];

    if (!testResults.connectionStatus) {
      guide.push('❌ FIRESTORE CONNECTION ISSUE:');
      guide.push('1. Check internet connection');
      guide.push('2. Verify Firebase project configuration');
      guide.push('3. See FIRESTORE_CONNECTION_FIX.md for detailed steps');
      guide.push('');
    }

    if (testResults.dataFetchResults.totalIssues === 0) {
      guide.push('❌ NO DATA FOUND:');
      guide.push('1. Add test data to Firestore "reports" collection');
      guide.push('2. Check Firestore security rules allow read access');
      guide.push('3. Verify collections exist in Firebase console');
      guide.push('4. Use Firebase console to manually add sample documents');
      guide.push('');
    }

    if (testResults.priorityTestResults.priorityTestsFailed > 0) {
      guide.push('❌ PRIORITY FIELD ISSUES:');
      guide.push('1. Ensure priority normalization is working');
      guide.push('2. Check Firestore data has valid priority values');
      guide.push('3. Verify UI components handle string priorities correctly');
      guide.push('');
    }

    guide.push('✅ NEXT STEPS:');
    guide.push('1. Run: await dataFetchTestSuite.runCompleteDataFetchTest()');
    guide.push('2. Check Firebase Console for data');
    guide.push('3. Verify Firestore security rules');
    guide.push('4. Add sample data if collections are empty');

    return guide;
  }
}

// Export singleton instance
export const dataFetchTestSuite = new DataFetchTestSuite();
export default dataFetchTestSuite;
