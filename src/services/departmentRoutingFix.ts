/**
 * Department Routing Fix
 * 
 * Fixes the issue where all reports are going to road field workers
 * instead of being properly distributed based on department
 */

import { firebaseService } from './firebaseService';

/**
 * Enhanced Department Routing Service
 * 
 * Provides correct mapping from department names to field worker groups
 */
class DepartmentRoutingService {
  
  /**
   * Department to Field Worker Group Mapping
   * Based on your requirements:
   * - "Road" → road field worker
   * - "Electrical" → electrical field worker  
   * - "Sanitation" → garbage worker
   * - "Sewerage" → garbage worker
   * - "Water Supply & Sewerage" → water department worker
   * - Others → other department field worker
   */
  private readonly departmentMappings = {
    // Road Department - Various forms
    road: [
      'road', 'roads', 'highway', 'street', 'road infrastructure', 
      'road maintenance', 'road construction', 'street repair'
    ],
    
    // Electrical Department - Various forms  
    electrical: [
      'electrical', 'electric', 'electricity', 'power', 'street lighting',
      'street light', 'electrical maintenance', 'power supply'
    ],
    
    // Garbage/Sanitation Department - Both Sanitation and Sewerage go here
    garbage: [
      'sanitation', 'garbage', 'waste', 'sewerage', 'drainage', 
      'cleaning', 'solid waste', 'waste management', 'sewer',
      'sewage', 'drain', 'waste collection'
    ],
    
    // Water Department - Water Supply & Sewerage
    water: [
      'water supply & sewerage', 'water supply', 'water', 
      'water distribution', 'pipeline', 'water pipe',
      'water connection', 'water supply sewerage'
    ]
  };

  /**
   * Normalize department name for consistent matching
   */
  private normalizeDepartmentName(department: string): string {
    if (!department) return '';
    return department.toLowerCase().trim();
  }

  /**
   * Map department to field worker group with enhanced logic
   */
  mapDepartmentToFieldWorkerGroup(department: string): 'road' | 'electrical' | 'garbage' | 'water' | 'other' {
    const normalized = this.normalizeDepartmentName(department);
    
    if (!normalized) {
      return 'other';
    }

    // Check each department category
    for (const [group, keywords] of Object.entries(this.departmentMappings)) {
      for (const keyword of keywords) {
        const normalizedKeyword = keyword.toLowerCase();
        
        // Exact match or contains match
        if (normalized === normalizedKeyword || 
            normalized.includes(normalizedKeyword) || 
            normalizedKeyword.includes(normalized)) {
          return group as 'road' | 'electrical' | 'garbage' | 'water';
        }
      }
    }
    
    // Default to "other" for unknown departments
    return 'other';
  }

  /**
   * Test department mapping with sample data
   */
  async testDepartmentMapping(): Promise<void> {
    console.log('🧪 TESTING DEPARTMENT MAPPING');
    console.log('=' .repeat(50));

    // Test cases based on your requirements
    const testCases = [
      { department: 'Road', expected: 'road' },
      { department: 'Roads', expected: 'road' },
      { department: 'road', expected: 'road' },
      { department: 'Highway', expected: 'road' },
      { department: 'Street', expected: 'road' },
      
      { department: 'Electrical', expected: 'electrical' },
      { department: 'electrical', expected: 'electrical' },
      { department: 'Electric', expected: 'electrical' },
      { department: 'Power', expected: 'electrical' },
      { department: 'Street Lighting', expected: 'electrical' },
      
      { department: 'Sanitation', expected: 'garbage' },
      { department: 'sanitation', expected: 'garbage' },
      { department: 'Garbage', expected: 'garbage' },
      { department: 'Waste', expected: 'garbage' },
      { department: 'Sewerage', expected: 'garbage' },
      { department: 'sewerage', expected: 'garbage' },
      { department: 'Drainage', expected: 'garbage' },
      
      { department: 'Water Supply & Sewerage', expected: 'water' },
      { department: 'water supply & sewerage', expected: 'water' },
      { department: 'Water Supply', expected: 'water' },
      { department: 'Water', expected: 'water' },
      { department: 'water', expected: 'water' },
      { department: 'Pipeline', expected: 'water' },
      
      { department: 'Unknown Department', expected: 'other' },
      { department: 'Random', expected: 'other' },
      { department: '', expected: 'other' },
    ];

    let passed = 0;
    let failed = 0;

    for (const testCase of testCases) {
      const result = this.mapDepartmentToFieldWorkerGroup(testCase.department);
      const success = result === testCase.expected;
      
      if (success) {
        passed++;
        console.log(`✅ "${testCase.department}" → ${result} field worker`);
      } else {
        failed++;
        console.log(`❌ "${testCase.department}" → ${result} field worker (expected: ${testCase.expected})`);
      }
    }

    console.log('\n📊 Test Results:');
    console.log(`✅ Passed: ${passed}`);
    console.log(`❌ Failed: ${failed}`);
    console.log(`📈 Success Rate: ${((passed / testCases.length) * 100).toFixed(1)}%`);
  }

  /**
   * Analyze current database and show distribution
   */
  async analyzeCurrentDistribution(): Promise<void> {
    console.log('🔍 ANALYZING CURRENT DISTRIBUTION');
    console.log('=' .repeat(50));

    try {
      // Get all reports from database
      const allReports = await firebaseService.getReports();
      console.log(`📊 Total reports in database: ${allReports.length}`);

      if (allReports.length === 0) {
        console.log('⚠️ No reports found in database');
        return;
      }

      // Analyze department distribution
      const departmentCounts: Record<string, number> = {};
      const fieldWorkerDistribution: Record<string, number> = {
        road: 0,
        electrical: 0,
        garbage: 0,
        water: 0,
        other: 0
      };

      console.log('\n📋 Department Analysis:');
      console.log('-'.repeat(30));

      for (const report of allReports) {
        const dept = report.department || 'Unknown';
        departmentCounts[dept] = (departmentCounts[dept] || 0) + 1;
        
        const fieldWorkerGroup = this.mapDepartmentToFieldWorkerGroup(dept);
        fieldWorkerDistribution[fieldWorkerGroup]++;
        
        console.log(`Report ${report.id}: "${dept}" → ${fieldWorkerGroup} field worker`);
      }

      console.log('\n📊 Department Counts:');
      console.log('-'.repeat(30));
      Object.entries(departmentCounts).forEach(([dept, count]) => {
        console.log(`  "${dept}": ${count} reports`);
      });

      console.log('\n🎯 Field Worker Distribution:');
      console.log('-'.repeat(30));
      Object.entries(fieldWorkerDistribution).forEach(([group, count]) => {
        console.log(`  ${group} field workers: ${count} reports`);
      });

      // Check if all going to road (the problem you mentioned)
      if (fieldWorkerDistribution.road === allReports.length) {
        console.log('\n❌ PROBLEM DETECTED: All reports going to road field workers!');
        console.log('This indicates the mapping logic needs to be fixed.');
      } else {
        console.log('\n✅ Distribution looks correct - reports are spread across different field worker groups');
      }

    } catch (error) {
      console.error('❌ Error analyzing distribution:', error);
    }
  }

  /**
   * Fix the firebaseService method with corrected logic
   */
  async fixFirebaseServiceMapping(): Promise<void> {
    console.log('🔧 FIXING FIREBASE SERVICE MAPPING');
    console.log('=' .repeat(50));

    console.log('The firebaseService.getReportsForFieldWorkerGroup method needs to be updated');
    console.log('with the corrected department mapping logic.');
    console.log('');
    console.log('Current issue: All reports are going to road field workers');
    console.log('Solution: Use the enhanced mapping logic from this service');
  }
}

// Export singleton instance
export const departmentRoutingService = new DepartmentRoutingService();
export default departmentRoutingService;
