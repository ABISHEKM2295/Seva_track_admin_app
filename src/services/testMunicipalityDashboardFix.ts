/**
 * Test Municipality Dashboard Fix
 * 
 * Tests the fixed municipality admin dashboard to ensure proper department distribution
 */

import { firebaseService } from './firebaseService';
import municipalityDashboardDiagnostic from './municipalityDashboardDiagnostic';

/**
 * Main test function for municipality dashboard fix
 */
async function testMunicipalityDashboardFix() {
  console.log('🧪 TESTING MUNICIPALITY DASHBOARD FIX');
  console.log('=' .repeat(50));
  console.log('');

  try {
    // Step 1: Run diagnostic to understand the current state
    console.log('STEP 1: Running comprehensive diagnostic');
    const diagnostic = await municipalityDashboardDiagnostic.runDashboardDiagnostic();
    console.log('');

    // Step 2: Test the fixed analytics
    console.log('STEP 2: Testing fixed analytics method');
    const analytics = await firebaseService.getAnalytics();
    console.log('');

    // Step 3: Compare with field worker distribution
    console.log('STEP 3: Comparing with field worker distribution');
    const fieldWorkerGroups: ('road' | 'electrical' | 'garbage' | 'drainage' | 'water' | 'other')[] = 
      ['road', 'electrical', 'garbage', 'drainage', 'water', 'other'];
    
    const fieldWorkerCounts: Record<string, number> = {};
    for (const group of fieldWorkerGroups) {
      try {
        const reports = await firebaseService.getReportsForFieldWorkerGroup(group);
        fieldWorkerCounts[group] = reports.length;
        console.log(`${group} field workers: ${reports.length} reports`);
      } catch (error) {
        console.log(`${group} field workers: Error - ${error}`);
        fieldWorkerCounts[group] = 0;
      }
    }
    console.log('');

    // Step 4: Validation and comparison
    console.log('STEP 4: Validation and comparison');
    console.log('-'.repeat(30));

    const analyticsTotal = Object.values(analytics.departmentStats).reduce((sum: number, stats: any) => sum + stats.total, 0);
    const fieldWorkerTotal = Object.values(fieldWorkerCounts).reduce((sum, count) => sum + count, 0);

    console.log(`📊 Analytics total: ${analyticsTotal}`);
    console.log(`📊 Field worker total: ${fieldWorkerTotal}`);
    console.log(`📊 Database total: ${diagnostic.totalReports}`);

    // Check consistency
    let allConsistent = true;
    console.log('\n🔍 Department consistency check:');
    
    Object.entries(analytics.departmentStats).forEach(([dept, stats]: [string, any]) => {
      const fieldWorkerCount = fieldWorkerCounts[dept] || 0;
      const isConsistent = stats.total === fieldWorkerCount;
      
      console.log(`${dept}: Analytics=${stats.total}, FieldWorker=${fieldWorkerCount} ${isConsistent ? '✅' : '❌'}`);
      
      if (!isConsistent) {
        allConsistent = false;
      }
    });

    // Step 5: Final assessment
    console.log('\n🎯 FINAL ASSESSMENT');
    console.log('=' .repeat(30));

    if (analyticsTotal === diagnostic.totalReports) {
      console.log('✅ All reports are properly distributed in analytics');
    } else {
      console.log(`❌ Analytics missing reports: ${diagnostic.totalReports - analyticsTotal} reports not mapped`);
    }

    if (allConsistent) {
      console.log('✅ Analytics and field worker distribution are consistent');
    } else {
      console.log('❌ Analytics and field worker distribution are inconsistent');
    }

    // Check if the original problem is fixed
    const roadCount = analytics.departmentStats.road?.total || 0;
    const otherDepartmentsCount = analyticsTotal - roadCount;
    
    console.log(`\n📋 Problem analysis:`);
    console.log(`Road department: ${roadCount} reports`);
    console.log(`Other departments: ${otherDepartmentsCount} reports`);
    
    if (roadCount === analyticsTotal && analyticsTotal > 0) {
      console.log('❌ PROBLEM STILL EXISTS: All reports still going to road department');
    } else if (otherDepartmentsCount > 0) {
      console.log('✅ PROBLEM FIXED: Reports are properly distributed across departments');
    } else {
      console.log('⚠️ No reports found or all reports are legitimately road-related');
    }

    // Step 6: Recommendations
    console.log('\n💡 RECOMMENDATIONS');
    console.log('-'.repeat(20));
    
    if (allConsistent && analyticsTotal === diagnostic.totalReports) {
      console.log('✅ Municipality dashboard is working correctly');
      console.log('✅ Department distribution is accurate');
      console.log('✅ No further action needed');
    } else {
      console.log('❌ Issues still exist:');
      if (analyticsTotal !== diagnostic.totalReports) {
        console.log('  - Some reports are not being mapped to any department');
        console.log('  - Check department mapping logic for edge cases');
      }
      if (!allConsistent) {
        console.log('  - Analytics and field worker distribution are inconsistent');
        console.log('  - Verify both use the same department mapping logic');
      }
    }

  } catch (error: any) {
    console.error('❌ Test execution failed:', error);
  }
}

// Export for use in other files
export { testMunicipalityDashboardFix };

// Auto-run if this file is executed directly
if (require.main === module) {
  testMunicipalityDashboardFix();
}
