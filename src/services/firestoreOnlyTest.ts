/**
 * Firestore Only Test Suite
 * 
 * Verifies that the system only returns real data from Firestore "reports" collection
 * and never returns mock data or hardcoded dummy issues.
 */

import { firebaseService } from './firebaseService';
import adminDashboardService from './adminDashboardService';

/**
 * Test Results Interface
 */
interface FirestoreTestResult {
  testName: string;
  passed: boolean;
  details: string[];
  issues: string[];
  dataSource: 'firestore' | 'mock' | 'empty' | 'error';
}

/**
 * Firestore Only Test Suite
 */
class FirestoreOnlyTestSuite {

  /**
   * Run comprehensive test to ensure no mock data is returned
   */
  async runCompleteTest(): Promise<{
    overallPassed: boolean;
    totalTests: number;
    passedTests: number;
    failedTests: number;
    testResults: FirestoreTestResult[];
    summary: string[];
  }> {
    console.log('🧪 FIRESTORE ONLY TEST SUITE');
    console.log('=' .repeat(50));
    console.log('Objective: Verify only real Firestore data is returned, never mock data');
    console.log('');

    const testResults: FirestoreTestResult[] = [];

    // Test 1: Basic Issues Fetch
    testResults.push(await this.testBasicIssuesFetch());

    // Test 2: Department Filtered Issues
    testResults.push(await this.testDepartmentFilteredIssues());

    // Test 3: Admin Dashboard Service
    testResults.push(await this.testAdminDashboardService());

    // Test 4: Field Worker Reports
    testResults.push(await this.testFieldWorkerReports());

    // Test 5: Error Handling (No Mock Fallback)
    testResults.push(await this.testErrorHandlingNoMockFallback());

    // Test 6: Data Source Verification
    testResults.push(await this.testDataSourceVerification());

    // Calculate results
    const passedTests = testResults.filter(result => result.passed).length;
    const failedTests = testResults.length - passedTests;
    const overallPassed = failedTests === 0;

    // Generate summary
    const summary = this.generateTestSummary(testResults, passedTests, failedTests, overallPassed);

    console.log('=' .repeat(50));
    console.log(overallPassed ? '✅ ALL TESTS PASSED - NO MOCK DATA DETECTED' : '❌ SOME TESTS FAILED - MOCK DATA STILL PRESENT');
    console.log(`📊 Results: ${passedTests}/${testResults.length} tests passed`);

    return {
      overallPassed,
      totalTests: testResults.length,
      passedTests,
      failedTests,
      testResults,
      summary,
    };
  }

  /**
   * Test 1: Basic Issues Fetch from Firestore
   */
  private async testBasicIssuesFetch(): Promise<FirestoreTestResult> {
    const testName = 'Basic Issues Fetch from Firestore';
    console.log(`🔄 Running Test: ${testName}`);

    try {
      const issues = await firebaseService.getIssues();
      
      const details = [
        `📊 Total issues fetched: ${issues.length}`,
        `🔍 Data type: ${Array.isArray(issues) ? 'Array' : typeof issues}`,
      ];

      let dataSource: 'firestore' | 'mock' | 'empty' | 'error' = 'empty';
      let passed = true;
      const issuesFound: string[] = [];

      if (issues.length > 0) {
        dataSource = 'firestore';
        
        // Check if data looks like real Firestore data vs mock data
        const sampleIssue = issues[0];
        details.push(`📋 Sample issue structure:`);
        details.push(`  - ID: ${sampleIssue.id}`);
        details.push(`  - Category: ${sampleIssue.category}`);
        details.push(`  - Department: ${sampleIssue.department}`);
        details.push(`  - Status: ${sampleIssue.status}`);
        
        // Check for mock data indicators
        if (this.isMockData(sampleIssue)) {
          passed = false;
          issuesFound.push('Data appears to be mock/dummy data');
          dataSource = 'mock';
        }
      } else {
        details.push('ℹ️ No issues found - this is acceptable if Firestore is empty');
      }

      console.log(passed ? '✅ PASSED' : '❌ FAILED');

      return {
        testName,
        passed,
        details,
        issues: issuesFound,
        dataSource,
      };

    } catch (error) {
      console.log('❌ FAILED');
      return {
        testName,
        passed: false,
        details: [],
        issues: [`Test execution error: ${error}`],
        dataSource: 'error',
      };
    }
  }

  /**
   * Test 2: Department Filtered Issues
   */
  private async testDepartmentFilteredIssues(): Promise<FirestoreTestResult> {
    const testName = 'Department Filtered Issues';
    console.log(`🔄 Running Test: ${testName}`);

    try {
      const departments = ['Roads', 'Electrical', 'Sanitation', 'Water'];
      const details: string[] = [];
      const issuesFound: string[] = [];
      let passed = true;
      let dataSource: 'firestore' | 'mock' | 'empty' | 'error' = 'empty';

      for (const department of departments) {
        const issues = await firebaseService.getIssues({ department });
        details.push(`${department}: ${issues.length} issues`);

        if (issues.length > 0) {
          dataSource = 'firestore';
          
          // Verify all issues belong to the requested department
          const wrongDepartment = issues.filter(issue => 
            !this.isDepartmentMatch(issue.department, department)
          );
          
          if (wrongDepartment.length > 0) {
            issuesFound.push(`${department}: ${wrongDepartment.length} issues with wrong department`);
            passed = false;
          }

          // Check for mock data
          if (issues.some(issue => this.isMockData(issue))) {
            issuesFound.push(`${department}: Contains mock data`);
            dataSource = 'mock';
            passed = false;
          }
        }
      }

      console.log(passed ? '✅ PASSED' : '❌ FAILED');

      return {
        testName,
        passed,
        details,
        issues: issuesFound,
        dataSource,
      };

    } catch (error) {
      console.log('❌ FAILED');
      return {
        testName,
        passed: false,
        details: [],
        issues: [`Test execution error: ${error}`],
        dataSource: 'error',
      };
    }
  }

  /**
   * Test 3: Admin Dashboard Service
   */
  private async testAdminDashboardService(): Promise<FirestoreTestResult> {
    const testName = 'Admin Dashboard Service';
    console.log(`🔄 Running Test: ${testName}`);

    try {
      const adminTypes = ['roads', 'electrical', 'sanitation', 'water', 'other'] as const;
      const details: string[] = [];
      const issuesFound: string[] = [];
      let passed = true;
      let dataSource: 'firestore' | 'mock' | 'empty' | 'error' = 'empty';

      for (const adminType of adminTypes) {
        const reports = await adminDashboardService.getReportsForAdmin(adminType);
        details.push(`${adminType} admin: ${reports.length} reports`);

        if (reports.length > 0) {
          dataSource = 'firestore';

          // Check for mock data indicators
          if (reports.some(report => this.isMockReportData(report))) {
            issuesFound.push(`${adminType}: Contains mock data`);
            dataSource = 'mock';
            passed = false;
          }
        }
      }

      console.log(passed ? '✅ PASSED' : '❌ FAILED');

      return {
        testName,
        passed,
        details,
        issues: issuesFound,
        dataSource,
      };

    } catch (error) {
      console.log('❌ FAILED');
      return {
        testName,
        passed: false,
        details: [],
        issues: [`Test execution error: ${error}`],
        dataSource: 'error',
      };
    }
  }

  /**
   * Test 4: Field Worker Reports
   */
  private async testFieldWorkerReports(): Promise<FirestoreTestResult> {
    const testName = 'Field Worker Reports';
    console.log(`🔄 Running Test: ${testName}`);

    try {
      const fieldWorkerGroups = ['road', 'electrical', 'garbage', 'water', 'other'] as const;
      const details: string[] = [];
      const issuesFound: string[] = [];
      let passed = true;
      let dataSource: 'firestore' | 'mock' | 'empty' | 'error' = 'empty';

      for (const group of fieldWorkerGroups) {
        const reports = await firebaseService.getReportsForFieldWorkerGroup(group);
        details.push(`${group} field workers: ${reports.length} reports`);

        if (reports.length > 0) {
          dataSource = 'firestore';

          // Check for mock data indicators
          if (reports.some(report => this.isMockReportData(report))) {
            issuesFound.push(`${group}: Contains mock data`);
            dataSource = 'mock';
            passed = false;
          }
        }
      }

      console.log(passed ? '✅ PASSED' : '❌ FAILED');

      return {
        testName,
        passed,
        details,
        issues: issuesFound,
        dataSource,
      };

    } catch (error) {
      console.log('❌ FAILED');
      return {
        testName,
        passed: false,
        details: [],
        issues: [`Test execution error: ${error}`],
        dataSource: 'error',
      };
    }
  }

  /**
   * Test 5: Error Handling (No Mock Fallback)
   */
  private async testErrorHandlingNoMockFallback(): Promise<FirestoreTestResult> {
    const testName = 'Error Handling - No Mock Fallback';
    console.log(`🔄 Running Test: ${testName}`);

    try {
      // Test with invalid filters that might cause errors
      const invalidFilterTests = [
        { department: 'NonExistentDepartment123' },
        { status: 'InvalidStatus456' },
        { priority: 'InvalidPriority789' },
      ];

      const details: string[] = [];
      const issuesFound: string[] = [];
      let passed = true;
      let dataSource: 'firestore' | 'mock' | 'empty' | 'error' = 'empty';

      for (const filters of invalidFilterTests) {
        const issues = await firebaseService.getIssues(filters);
        const filterDesc = Object.entries(filters).map(([k, v]) => `${k}=${v}`).join(', ');
        details.push(`Invalid filter (${filterDesc}): ${issues.length} issues`);

        // Should return empty array, not mock data
        if (issues.length > 0) {
          // Check if it's mock data
          if (issues.some(issue => this.isMockData(issue))) {
            issuesFound.push(`Invalid filter returned mock data instead of empty array`);
            dataSource = 'mock';
            passed = false;
          } else {
            dataSource = 'firestore';
          }
        }
      }

      console.log(passed ? '✅ PASSED' : '❌ FAILED');

      return {
        testName,
        passed,
        details,
        issues: issuesFound,
        dataSource,
      };

    } catch (error) {
      console.log('❌ FAILED');
      return {
        testName,
        passed: false,
        details: [],
        issues: [`Test execution error: ${error}`],
        dataSource: 'error',
      };
    }
  }

  /**
   * Test 6: Data Source Verification
   */
  private async testDataSourceVerification(): Promise<FirestoreTestResult> {
    const testName = 'Data Source Verification';
    console.log(`🔄 Running Test: ${testName}`);

    try {
      // Debug Firestore data to verify source
      const debug = await adminDashboardService.debugDepartmentValues();
      
      const details = [
        `📊 Unique departments in Firestore: ${debug.uniqueDepartments.length}`,
        `📋 Total reports across all departments: ${Object.values(debug.departmentCounts).reduce((a, b) => a + b, 0)}`,
        `🔍 Sample departments: ${debug.uniqueDepartments.slice(0, 5).join(', ')}`,
      ];

      // Check if we're getting real Firestore data
      const hasRealData = debug.uniqueDepartments.length > 0 && 
                         !debug.uniqueDepartments.every(dept => this.isMockDepartmentName(dept));

      let dataSource: 'firestore' | 'mock' | 'empty' | 'error' = 'empty';
      let passed = true;
      const issuesFound: string[] = [];

      if (debug.uniqueDepartments.length === 0) {
        details.push('ℹ️ No departments found - Firestore may be empty');
        dataSource = 'empty';
      } else if (hasRealData) {
        details.push('✅ Real Firestore data detected');
        dataSource = 'firestore';
      } else {
        details.push('❌ Data appears to be mock/dummy data');
        issuesFound.push('Department names suggest mock data');
        dataSource = 'mock';
        passed = false;
      }

      console.log(passed ? '✅ PASSED' : '❌ FAILED');

      return {
        testName,
        passed,
        details,
        issues: issuesFound,
        dataSource,
      };

    } catch (error) {
      console.log('❌ FAILED');
      return {
        testName,
        passed: false,
        details: [],
        issues: [`Test execution error: ${error}`],
        dataSource: 'error',
      };
    }
  }

  /**
   * Check if issue data appears to be mock data
   */
  private isMockData(issue: any): boolean {
    // Check for common mock data indicators
    const mockIndicators = [
      'mock', 'dummy', 'test', 'sample', 'demo',
      'example.com', 'placeholder', 'lorem ipsum',
      'water-issue-', 'road-issue-', 'electrical-issue-',
      'via.placeholder.com'
    ];

    const textFields = [
      issue.id, issue.title, issue.description, issue.category,
      issue.reportedBy?.name, issue.reportedBy?.email,
      issue.location?.address
    ].filter(Boolean);

    return textFields.some(field => 
      mockIndicators.some(indicator => 
        field.toString().toLowerCase().includes(indicator)
      )
    );
  }

  /**
   * Check if report data appears to be mock data
   */
  private isMockReportData(report: any): boolean {
    const mockIndicators = [
      'mock', 'dummy', 'test', 'sample', 'demo',
      'example.com', 'placeholder', 'lorem ipsum'
    ];

    const textFields = [
      report.id, report.category, report.description,
      report.user?.email, report.location?.address
    ].filter(Boolean);

    return textFields.some(field => 
      mockIndicators.some(indicator => 
        field.toString().toLowerCase().includes(indicator)
      )
    );
  }

  /**
   * Check if department name appears to be mock
   */
  private isMockDepartmentName(department: string): boolean {
    const mockDepartmentIndicators = [
      'mock', 'dummy', 'test', 'sample', 'demo'
    ];

    return mockDepartmentIndicators.some(indicator => 
      department.toLowerCase().includes(indicator)
    );
  }

  /**
   * Check if department names match (handles variations)
   */
  private isDepartmentMatch(dept1: string, dept2: string): boolean {
    const d1 = dept1.toLowerCase().trim();
    const d2 = dept2.toLowerCase().trim();
    
    return d1 === d2 || d1.includes(d2) || d2.includes(d1);
  }

  /**
   * Generate comprehensive test summary
   */
  private generateTestSummary(
    testResults: FirestoreTestResult[],
    passedTests: number,
    failedTests: number,
    overallPassed: boolean
  ): string[] {
    const summary = [
      '📋 FIRESTORE ONLY TEST SUMMARY',
      '=' .repeat(40),
      `🕐 Test Run Completed: ${new Date().toISOString()}`,
      `📊 Overall Result: ${overallPassed ? '✅ PASSED' : '❌ FAILED'}`,
      `🧪 Total Tests: ${testResults.length}`,
      `✅ Passed: ${passedTests}`,
      `❌ Failed: ${failedTests}`,
      '',
      '📋 Individual Test Results:',
    ];

    testResults.forEach((result, index) => {
      summary.push(`${index + 1}. ${result.testName}: ${result.passed ? '✅ PASSED' : '❌ FAILED'} (${result.dataSource})`);
      if (!result.passed && result.issues.length > 0) {
        result.issues.forEach(issue => {
          summary.push(`   Issue: ${issue}`);
        });
      }
    });

    if (overallPassed) {
      summary.push('');
      summary.push('🎉 EXCELLENT! All tests passed.');
      summary.push('✅ System is only returning real Firestore data');
      summary.push('✅ No mock data fallbacks detected');
      summary.push('✅ Error handling returns empty arrays, not mock data');
      summary.push('✅ Department filtering works correctly');
    } else {
      summary.push('');
      summary.push('⚠️ ATTENTION REQUIRED:');
      summary.push('Some tests failed. The system may still be returning mock data.');
      summary.push('Please review the failed tests and ensure:');
      summary.push('1. All getMockIssues() calls are removed');
      summary.push('2. Error handling returns empty arrays, not mock data');
      summary.push('3. Firestore queries use "reports" collection, not "issues"');
      summary.push('4. Field mapping is correct for Firestore documents');
    }

    return summary;
  }

  /**
   * Quick verification method
   */
  async quickVerifyNoMockData(): Promise<void> {
    console.log('⚡ QUICK VERIFICATION - NO MOCK DATA');
    console.log('=' .repeat(40));

    try {
      // Test basic fetch
      const issues = await firebaseService.getIssues();
      console.log(`📊 Issues fetched: ${issues.length}`);

      if (issues.length > 0) {
        const hasMockData = issues.some(issue => this.isMockData(issue));
        if (hasMockData) {
          console.log('❌ MOCK DATA DETECTED in issues');
        } else {
          console.log('✅ Real Firestore data confirmed');
        }
      } else {
        console.log('ℹ️ No issues found - Firestore may be empty');
      }

      // Test admin dashboard
      const roadReports = await adminDashboardService.getReportsForAdmin('roads');
      console.log(`📊 Roads admin reports: ${roadReports.length}`);

      if (roadReports.length > 0) {
        const hasMockData = roadReports.some(report => this.isMockReportData(report));
        if (hasMockData) {
          console.log('❌ MOCK DATA DETECTED in admin dashboard');
        } else {
          console.log('✅ Admin dashboard using real data');
        }
      }

    } catch (error) {
      console.error('❌ Quick verification failed:', error);
    }
  }
}

// Export singleton instance
export const firestoreOnlyTestSuite = new FirestoreOnlyTestSuite();
export default firestoreOnlyTestSuite;
