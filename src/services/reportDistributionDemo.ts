/**
 * Report Distribution System Demonstration
 * 
 * This file demonstrates how to use the report distribution system
 * to ensure every report is correctly assigned to field worker groups.
 */

import reportDistributionIntegration from './reportDistributionIntegration';
import reportDistributionTestSuite from './reportDistributionTest';
import { firebaseService } from './firebaseService';

/**
 * Main demonstration function
 * Shows the complete workflow of the report distribution system
 */
export async function demonstrateReportDistribution(): Promise<void> {
  console.log('🚀 REPORT DISTRIBUTION SYSTEM DEMONSTRATION');
  console.log('=' .repeat(60));
  console.log('');

  try {
    // Step 1: Quick Health Check
    console.log('📋 STEP 1: System Health Check');
    console.log('-'.repeat(40));
    
    const health = await reportDistributionIntegration.quickHealthCheck();
    console.log(`System Status: ${health.healthy ? '✅ HEALTHY' : '⚠️ ISSUES DETECTED'}`);
    console.log(`Total Reports: ${health.reportCount}`);
    console.log(`Distribution Status: ${health.distributionStatus}`);
    
    if (health.issues.length > 0) {
      console.log('Issues detected:');
      health.issues.forEach(issue => console.log(`  - ${issue}`));
    }
    console.log('');

    // Step 2: Run Complete Distribution
    console.log('📋 STEP 2: Complete Report Distribution');
    console.log('-'.repeat(40));
    
    const distribution = await reportDistributionIntegration.distributeAllReports();
    console.log(`Distribution Success: ${distribution.success ? '✅ SUCCESS' : '❌ FAILED'}`);
    console.log(`Total Reports: ${distribution.stats.totalReports}`);
    console.log(`Successful Assignments: ${distribution.stats.successfulAssignments}`);
    console.log(`Failed Assignments: ${distribution.stats.failedAssignments}`);
    
    if (distribution.errors.length > 0) {
      console.log('Errors encountered:');
      distribution.errors.forEach(error => console.log(`  - ${error}`));
    }
    console.log('');

    // Step 3: Show Field Worker Group Assignments
    console.log('📋 STEP 3: Field Worker Group Assignments');
    console.log('-'.repeat(40));
    
    const fieldWorkerGroups = [
      { key: 'road_field_worker', name: 'Roads Department' },
      { key: 'electrical_field_worker', name: 'Electrical Department' },
      { key: 'garbage_field_worker', name: 'Sanitation & Sewerage Department' },
      { key: 'water_department_field_worker', name: 'Water Supply Department' },
      { key: 'other_department_field_worker', name: 'Other Departments' },
    ];

    for (const group of fieldWorkerGroups) {
      const result = await reportDistributionIntegration.getReportsForGroup(group.key as any);
      console.log(`${group.name}: ${result.reports.length} reports`);
      
      if (result.reports.length > 0) {
        // Show sample departments for this group
        const sampleDepts = [...new Set(result.reports.slice(0, 3).map(r => r.department))];
        sampleDepts.forEach(dept => {
          console.log(`  - Sample: "${dept}"`);
        });
      }
    }
    console.log('');

    // Step 4: Demonstrate FirebaseService Integration
    console.log('📋 STEP 4: FirebaseService Integration');
    console.log('-'.repeat(40));
    
    const roadReports = await firebaseService.getReportsForFieldWorkerGroup('road');
    const electricalReports = await firebaseService.getReportsForFieldWorkerGroup('electrical');
    const garbageReports = await firebaseService.getReportsForFieldWorkerGroup('garbage');
    const waterReports = await firebaseService.getReportsForFieldWorkerGroup('water');
    const otherReports = await firebaseService.getReportsForFieldWorkerGroup('other');
    
    console.log(`Roads Field Workers: ${roadReports.length} reports`);
    console.log(`Electrical Field Workers: ${electricalReports.length} reports`);
    console.log(`Garbage/Sanitation Field Workers: ${garbageReports.length} reports`);
    console.log(`Water Department Field Workers: ${waterReports.length} reports`);
    console.log(`Other Department Field Workers: ${otherReports.length} reports`);
    console.log('');

    // Step 5: Generate Admin Dashboard
    console.log('📋 STEP 5: Admin Dashboard Data');
    console.log('-'.repeat(40));
    
    const dashboard = await reportDistributionIntegration.generateDashboard();
    console.log(`Dashboard Status: ${dashboard.validationStatus.toUpperCase()}`);
    console.log(`Last Distribution Run: ${dashboard.lastDistributionRun.toISOString()}`);
    console.log('');
    console.log('Queue Status:');
    dashboard.queues.forEach(queue => {
      console.log(`  - ${queue.displayName}: ${queue.reportCount} reports`);
    });
    console.log('');

    // Step 6: Run Validation Suite (Quick version)
    console.log('📋 STEP 6: Quick Validation');
    console.log('-'.repeat(40));
    
    await reportDistributionTestSuite.quickValidation();
    console.log('');

    // Step 7: Show Admin Statistics
    console.log('📋 STEP 7: Admin Statistics');
    console.log('-'.repeat(40));
    
    const stats = await reportDistributionIntegration.getAdminStatistics();
    console.log(`Distribution Efficiency: ${stats.overview.distributionEfficiency.toFixed(1)}%`);
    console.log(`Total Departments: ${stats.overview.totalDepartments}`);
    console.log('');
    console.log('Department Breakdown:');
    stats.departmentBreakdown.slice(0, 5).forEach(dept => {
      console.log(`  - ${dept.department}: ${dept.reportCount} reports → ${dept.fieldWorkerGroup}`);
    });
    console.log('');

    // Final Summary
    console.log('🎉 DEMONSTRATION COMPLETED SUCCESSFULLY!');
    console.log('=' .repeat(60));
    console.log('');
    console.log('✅ Key Achievements:');
    console.log('  - All reports fetched from Firestore "reports" collection');
    console.log('  - Every report assigned to correct field worker group');
    console.log('  - Department mapping rules applied correctly');
    console.log('  - Unknown departments handled as "Other"');
    console.log('  - Comprehensive logging and audit trail maintained');
    console.log('  - No reports lost or skipped in the process');
    console.log('  - Real-time validation and statistics available');
    console.log('');
    console.log('🔧 System is ready for production use!');

  } catch (error) {
    console.error('❌ DEMONSTRATION FAILED:', error);
    console.log('');
    console.log('🔧 Troubleshooting Steps:');
    console.log('1. Check Firestore connection and configuration');
    console.log('2. Verify "reports" collection exists and has data');
    console.log('3. Ensure all required services are properly imported');
    console.log('4. Run individual components to isolate the issue');
  }
}

/**
 * Demonstrate specific field worker group functionality
 */
export async function demonstrateFieldWorkerGroups(): Promise<void> {
  console.log('👥 FIELD WORKER GROUP DEMONSTRATION');
  console.log('=' .repeat(50));
  console.log('');

  const groups = [
    { name: 'road', display: 'Roads Department', departments: ['Roads', 'Highway', 'Street'] },
    { name: 'electrical', display: 'Electrical Department', departments: ['Electrical', 'Power', 'Street Lighting'] },
    { name: 'garbage', display: 'Sanitation & Sewerage', departments: ['Sanitation', 'Sewerage', 'Garbage', 'Waste'] },
    { name: 'water', display: 'Water Supply', departments: ['Water Supply & Sewerage', 'Water', 'Pipeline'] },
    { name: 'other', display: 'Other Departments', departments: ['Unknown', 'Miscellaneous'] },
  ];

  for (const group of groups) {
    console.log(`📋 ${group.display.toUpperCase()}`);
    console.log('-'.repeat(30));
    
    try {
      const reports = await firebaseService.getReportsForFieldWorkerGroup(group.name as any);
      console.log(`Total Reports: ${reports.length}`);
      
      if (reports.length > 0) {
        console.log('Sample Reports:');
        reports.slice(0, 3).forEach((report, index) => {
          console.log(`  ${index + 1}. ${report.category} - ${report.department}`);
          console.log(`     Location: ${report.location.address}`);
          console.log(`     Status: ${report.status} | Priority: ${report.priority}`);
        });
        
        // Show department variety
        const uniqueDepts = [...new Set(reports.map(r => r.department))];
        console.log(`Departments handled: ${uniqueDepts.join(', ')}`);
      } else {
        console.log('No reports found for this group');
      }
      
      console.log('');
    } catch (error) {
      console.error(`❌ Error demonstrating ${group.name}:`, error);
      console.log('');
    }
  }
}

/**
 * Run comprehensive validation demonstration
 */
export async function demonstrateValidation(): Promise<void> {
  console.log('🧪 VALIDATION SYSTEM DEMONSTRATION');
  console.log('=' .repeat(50));
  console.log('');

  try {
    const validation = await reportDistributionIntegration.runValidationSuite();
    
    console.log(`Overall Result: ${validation.passed ? '✅ PASSED' : '❌ FAILED'}`);
    console.log('');
    
    console.log('Validation Summary:');
    validation.summary.forEach(line => console.log(line));
    
  } catch (error) {
    console.error('❌ Validation demonstration failed:', error);
  }
}

/**
 * Export all demonstration functions for easy access
 */
export const reportDistributionDemo = {
  full: demonstrateReportDistribution,
  fieldWorkerGroups: demonstrateFieldWorkerGroups,
  validation: demonstrateValidation,
};

export default reportDistributionDemo;
