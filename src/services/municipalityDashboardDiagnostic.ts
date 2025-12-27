/**
 * Municipality Dashboard Diagnostic
 * 
 * Diagnoses why municipality admin dashboard shows incorrect department distribution
 * (5 total issues but only 3 in road, others showing 0)
 */

import { firebaseService } from './firebaseService';

/**
 * Municipality Dashboard Diagnostic Suite
 */
class MunicipalityDashboardDiagnostic {

  /**
   * Run comprehensive diagnostic of municipality dashboard data
   */
  async runDashboardDiagnostic(): Promise<{
    totalReports: number;
    departmentBreakdown: Record<string, number>;
    actualDepartmentValues: string[];
    currentAnalyticsResult: any;
    issueAnalysis: string[];
    recommendations: string[];
  }> {
    console.log('🔍 MUNICIPALITY DASHBOARD DIAGNOSTIC');
    console.log('=' .repeat(50));

    const result = {
      totalReports: 0,
      departmentBreakdown: {} as Record<string, number>,
      actualDepartmentValues: [] as string[],
      currentAnalyticsResult: null as any,
      issueAnalysis: [] as string[],
      recommendations: [] as string[]
    };

    try {
      // Step 1: Get all reports from database
      console.log('📊 Step 1: Fetching all reports from Firestore');
      const allReports = await firebaseService.getReports();
      result.totalReports = allReports.length;
      
      console.log(`✅ Found ${allReports.length} total reports`);

      if (allReports.length === 0) {
        result.issueAnalysis.push('⚠️ No reports found in database');
        return result;
      }

      // Step 2: Analyze actual department values
      console.log('\n📋 Step 2: Analyzing actual department values');
      const departmentCounts: Record<string, number> = {};
      const uniqueDepartments = new Set<string>();

      allReports.forEach(report => {
        const dept = report.department || 'Unknown';
        uniqueDepartments.add(dept);
        departmentCounts[dept] = (departmentCounts[dept] || 0) + 1;
      });

      result.actualDepartmentValues = Array.from(uniqueDepartments);
      result.departmentBreakdown = departmentCounts;

      console.log('📋 Actual departments found in database:');
      Object.entries(departmentCounts).forEach(([dept, count]) => {
        console.log(`  - "${dept}": ${count} reports`);
      });

      // Step 3: Test current analytics method
      console.log('\n🔄 Step 3: Testing current getAnalytics() method');
      const currentAnalytics = await firebaseService.getAnalytics();
      result.currentAnalyticsResult = currentAnalytics;

      console.log('📊 Current analytics result:');
      console.log(`  Total Issues: ${currentAnalytics.totalIssues}`);
      console.log('  Department Stats:');
      Object.entries(currentAnalytics.departmentStats).forEach(([dept, stats]: [string, any]) => {
        console.log(`    ${dept}: ${stats.total} total, ${stats.resolved} resolved, ${stats.pending} pending`);
      });

      // Step 4: Analyze the problem
      console.log('\n🔍 Step 4: Problem Analysis');
      
      // Check if total matches
      if (currentAnalytics.totalIssues !== allReports.length) {
        const issue = `❌ Total mismatch: Analytics shows ${currentAnalytics.totalIssues} but database has ${allReports.length}`;
        console.log(issue);
        result.issueAnalysis.push(issue);
      }

      // Check department distribution
      const analyticsTotal = Object.values(currentAnalytics.departmentStats).reduce((sum: number, stats: any) => sum + stats.total, 0);
      if (analyticsTotal !== allReports.length) {
        const issue = `❌ Department distribution issue: Analytics departments total ${analyticsTotal} but should be ${allReports.length}`;
        console.log(issue);
        result.issueAnalysis.push(issue);
      }

      // Check which departments are missing
      const analyticsDepts = Object.keys(currentAnalytics.departmentStats);
      const actualDepts = result.actualDepartmentValues;
      
      console.log('\n📋 Department Mapping Analysis:');
      console.log('Analytics expects:', analyticsDepts);
      console.log('Database contains:', actualDepts);

      // Check mapping issues
      actualDepts.forEach(actualDept => {
        let mapped = false;
        analyticsDepts.forEach(analyticsDept => {
          if (actualDept.toLowerCase().includes(analyticsDept)) {
            mapped = true;
            console.log(`✅ "${actualDept}" → ${analyticsDept} (mapped)`);
          }
        });
        if (!mapped) {
          const issue = `❌ "${actualDept}" → No mapping found`;
          console.log(issue);
          result.issueAnalysis.push(issue);
        }
      });

      // Step 5: Generate recommendations
      console.log('\n💡 Step 5: Recommendations');
      
      if (result.issueAnalysis.length > 0) {
        result.recommendations.push('Fix department mapping logic in getAnalytics() method');
        result.recommendations.push('Use the same department routing logic as field worker distribution');
        result.recommendations.push('Handle exact department name matching instead of includes()');
        
        if (actualDepts.some(d => !analyticsDepts.some(a => d.toLowerCase().includes(a)))) {
          result.recommendations.push('Add mapping for unmapped departments or assign them to "others"');
        }
      } else {
        result.recommendations.push('✅ No issues found - analytics are working correctly');
      }

      // Step 6: Test field worker distribution for comparison
      console.log('\n🔄 Step 6: Testing field worker distribution for comparison');
      const fieldWorkerGroups: ('road' | 'electrical' | 'garbage' | 'drainage' | 'water' | 'other')[] = 
        ['road', 'electrical', 'garbage', 'drainage', 'water', 'other'];
      
      for (const group of fieldWorkerGroups) {
        try {
          const groupReports = await firebaseService.getReportsForFieldWorkerGroup(group);
          console.log(`${group} field workers: ${groupReports.length} reports`);
        } catch (error) {
          console.log(`${group} field workers: Error - ${error}`);
        }
      }

    } catch (error) {
      console.error('❌ Diagnostic error:', error);
      result.issueAnalysis.push(`Diagnostic execution error: ${error}`);
    }

    return result;
  }

  /**
   * Quick check to identify the main issue
   */
  async quickDashboardCheck(): Promise<void> {
    console.log('⚡ QUICK MUNICIPALITY DASHBOARD CHECK');
    console.log('-'.repeat(40));

    try {
      const allReports = await firebaseService.getReports();
      const analytics = await firebaseService.getAnalytics();

      console.log(`📊 Database: ${allReports.length} total reports`);
      console.log(`📊 Analytics: ${analytics.totalIssues} total issues`);

      console.log('\n📋 Department breakdown:');
      Object.entries(analytics.departmentStats).forEach(([dept, stats]: [string, any]) => {
        console.log(`  ${dept}: ${stats.total} reports`);
      });

      console.log('\n📋 Actual departments in database:');
      const deptCounts: Record<string, number> = {};
      allReports.forEach(r => {
        const dept = r.department || 'Unknown';
        deptCounts[dept] = (deptCounts[dept] || 0) + 1;
      });
      Object.entries(deptCounts).forEach(([dept, count]) => {
        console.log(`  "${dept}": ${count} reports`);
      });

      // Quick analysis
      const analyticsTotal = Object.values(analytics.departmentStats).reduce((sum: number, stats: any) => sum + stats.total, 0);
      
      if (analyticsTotal !== allReports.length) {
        console.log('\n❌ ISSUE IDENTIFIED: Department mapping is not working correctly');
        console.log('The analytics department filtering is missing some reports');
      } else {
        console.log('\n✅ Department distribution appears correct');
      }

    } catch (error) {
      console.error('❌ Quick check failed:', error);
    }
  }
}

// Export singleton instance
export const municipalityDashboardDiagnostic = new MunicipalityDashboardDiagnostic();
export default municipalityDashboardDiagnostic;
