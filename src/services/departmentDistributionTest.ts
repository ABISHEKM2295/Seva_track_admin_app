/**
 * Department Distribution Test
 * 
 * Tests the fixed department routing to ensure reports are correctly
 * distributed to field workers based on department
 */

import { firebaseService } from './firebaseService';
import departmentRoutingService from './departmentRoutingFix';

/**
 * Department Distribution Test Suite
 */
class DepartmentDistributionTestSuite {

  /**
   * Run comprehensive department distribution test
   */
  async runDistributionTest(): Promise<{
    success: boolean;
    totalReports: number;
    distribution: Record<string, number>;
    details: string[];
    errors: string[];
  }> {
    console.log('🧪 DEPARTMENT DISTRIBUTION TEST');
    console.log('=' .repeat(50));

    const result = {
      success: false,
      totalReports: 0,
      distribution: {
        road: 0,
        electrical: 0,
        garbage: 0,
        drainage: 0,
        water: 0,
        other: 0
      },
      details: [] as string[],
      errors: [] as string[]
    };

    try {
      // Step 1: Get all reports
      console.log('📊 Step 1: Fetching all reports from Firestore');
      const allReports = await firebaseService.getReports();
      result.totalReports = allReports.length;
      
      if (allReports.length === 0) {
        result.details.push('⚠️ No reports found in database');
        return result;
      }

      console.log(`✅ Found ${allReports.length} total reports`);
      result.details.push(`Total reports in database: ${allReports.length}`);

      // Step 2: Show unique departments in database
      const uniqueDepartments = [...new Set(allReports.map(r => r.department))];
      console.log('\n📋 Unique departments found in database:');
      uniqueDepartments.forEach(dept => {
        const count = allReports.filter(r => r.department === dept).length;
        console.log(`  - "${dept}": ${count} reports`);
        result.details.push(`Department "${dept}": ${count} reports`);
      });

      // Step 3: Test distribution for each field worker group
      console.log('\n🎯 Step 2: Testing field worker distribution');
      const fieldWorkerGroups: ('road' | 'electrical' | 'garbage' | 'drainage' | 'water' | 'other')[] = 
        ['road', 'electrical', 'garbage', 'drainage', 'water', 'other'];

      for (const group of fieldWorkerGroups) {
        console.log(`\n🔄 Testing ${group} field workers:`);
        
        try {
          const groupReports = await firebaseService.getReportsForFieldWorkerGroup(group);
          result.distribution[group] = groupReports.length;
          
          console.log(`✅ ${group} field workers: ${groupReports.length} reports`);
          result.details.push(`${group} field workers: ${groupReports.length} reports`);
          
          // Show which departments are assigned to this group
          if (groupReports.length > 0) {
            const groupDepartments = [...new Set(groupReports.map(r => r.department))];
            console.log(`  Departments: ${groupDepartments.map(d => `"${d}"`).join(', ')}`);
          }
          
        } catch (error: any) {
          console.error(`❌ Error testing ${group}:`, error);
          result.errors.push(`Error testing ${group}: ${error.message}`);
        }
      }

      // Step 4: Validation checks
      console.log('\n🔍 Step 3: Validation checks');
      
      const totalDistributed = Object.values(result.distribution).reduce((sum, count) => sum + count, 0);
      
      // Check 1: All reports are distributed
      if (totalDistributed === result.totalReports) {
        console.log('✅ All reports are distributed (no reports lost)');
        result.details.push('✅ All reports are distributed');
      } else {
        console.log(`❌ Report count mismatch: ${totalDistributed} distributed vs ${result.totalReports} total`);
        result.errors.push(`Report count mismatch: ${totalDistributed} distributed vs ${result.totalReports} total`);
      }

      // Check 2: Not all reports going to road (the original problem)
      if (result.distribution.road === result.totalReports && result.totalReports > 0) {
        console.log('❌ PROBLEM STILL EXISTS: All reports going to road field workers!');
        result.errors.push('All reports still going to road field workers');
      } else {
        console.log('✅ Reports are properly distributed across different field worker groups');
        result.details.push('✅ Reports properly distributed across groups');
      }

      // Check 3: Specific department requirements
      console.log('\n📋 Step 4: Checking specific department requirements');
      
      const departmentChecks = [
        { dept: 'Road', expectedGroup: 'road' },
        { dept: 'Roads', expectedGroup: 'road' },
        { dept: 'Electrical', expectedGroup: 'electrical' },
        { dept: 'Street Light', expectedGroup: 'electrical' },
        { dept: 'Street Lighting', expectedGroup: 'electrical' },
        { dept: 'Sanitation', expectedGroup: 'garbage' },
        { dept: 'Sewerage', expectedGroup: 'garbage' },
        { dept: 'Waste', expectedGroup: 'drainage' },
        { dept: 'Drainage', expectedGroup: 'drainage' },
        { dept: 'Water Supply & Sewerage', expectedGroup: 'water' },
        { dept: 'Water', expectedGroup: 'water' }
      ];

      for (const check of departmentChecks) {
        const reportsWithDept = allReports.filter(r => 
          r.department.toLowerCase() === check.dept.toLowerCase()
        );
        
        if (reportsWithDept.length > 0) {
          const groupReports = await firebaseService.getReportsForFieldWorkerGroup(check.expectedGroup as any);
          const correctlyAssigned = reportsWithDept.every(report => 
            groupReports.some(gr => gr.id === report.id)
          );
          
          if (correctlyAssigned) {
            console.log(`✅ "${check.dept}" reports correctly assigned to ${check.expectedGroup} field workers`);
            result.details.push(`✅ "${check.dept}" → ${check.expectedGroup} field workers`);
          } else {
            console.log(`❌ "${check.dept}" reports NOT correctly assigned to ${check.expectedGroup} field workers`);
            result.errors.push(`"${check.dept}" reports not correctly assigned`);
          }
        }
      }

      // Final success determination
      result.success = result.errors.length === 0 && totalDistributed === result.totalReports;

      console.log('\n📊 FINAL RESULTS:');
      console.log(`Success: ${result.success ? '✅ PASSED' : '❌ FAILED'}`);
      console.log(`Total Reports: ${result.totalReports}`);
      console.log(`Distribution:`);
      Object.entries(result.distribution).forEach(([group, count]) => {
        console.log(`  - ${group}: ${count} reports`);
      });

      if (result.errors.length > 0) {
        console.log('\n❌ Errors found:');
        result.errors.forEach(error => console.log(`  - ${error}`));
      }

    } catch (error: any) {
      console.error('❌ Test execution error:', error);
      result.errors.push(`Test execution error: ${error.message}`);
    }

    return result;
  }

  /**
   * Quick test to verify the fix is working
   */
  async quickDistributionCheck(): Promise<boolean> {
    console.log('⚡ QUICK DISTRIBUTION CHECK');
    console.log('-'.repeat(30));

    try {
      const allReports = await firebaseService.getReports();
      
      if (allReports.length === 0) {
        console.log('ℹ️ No reports found - cannot test distribution');
        return true;
      }

      // Check if all reports are going to road (the problem)
      const roadReports = await firebaseService.getReportsForFieldWorkerGroup('road');
      const allGoingToRoad = roadReports.length === allReports.length;

      if (allGoingToRoad) {
        console.log('❌ PROBLEM DETECTED: All reports still going to road field workers');
        return false;
      } else {
        console.log('✅ Distribution appears to be working - reports spread across groups');
        return true;
      }

    } catch (error: any) {
      console.error('❌ Quick check failed:', error);
      return false;
    }
  }

  /**
   * Show detailed distribution breakdown
   */
  async showDistributionBreakdown(): Promise<void> {
    console.log('📊 DETAILED DISTRIBUTION BREAKDOWN');
    console.log('=' .repeat(50));

    try {
      const allReports = await firebaseService.getReports();
      
      if (allReports.length === 0) {
        console.log('⚠️ No reports found in database');
        return;
      }

      console.log(`📋 Total Reports: ${allReports.length}`);
      console.log('\n🎯 Distribution by Field Worker Group:');

      const groups: ('road' | 'electrical' | 'garbage' | 'drainage' | 'water' | 'other')[] = 
        ['road', 'electrical', 'garbage', 'drainage', 'water', 'other'];

      for (const group of groups) {
        console.log(`\n${group.toUpperCase()} FIELD WORKERS:`);
        console.log('-'.repeat(20));
        
        const groupReports = await firebaseService.getReportsForFieldWorkerGroup(group);
        console.log(`Total: ${groupReports.length} reports`);
        
        if (groupReports.length > 0) {
          const departmentCounts: Record<string, number> = {};
          groupReports.forEach(report => {
            const dept = report.department || 'Unknown';
            departmentCounts[dept] = (departmentCounts[dept] || 0) + 1;
          });
          
          console.log('Departments:');
          Object.entries(departmentCounts).forEach(([dept, count]) => {
            console.log(`  - "${dept}": ${count} reports`);
          });
        }
      }

    } catch (error: any) {
      console.error('❌ Error showing breakdown:', error);
    }
  }
}

// Export singleton instance
export const departmentDistributionTestSuite = new DepartmentDistributionTestSuite();
export default departmentDistributionTestSuite;
