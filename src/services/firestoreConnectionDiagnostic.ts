/**
 * Firestore Connection Diagnostic Tool
 * 
 * Helps diagnose and fix Firestore connection issues
 */

import { db } from '../config/firebase';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';

/**
 * Firestore Connection Diagnostic
 */
class FirestoreConnectionDiagnostic {

  /**
   * Run comprehensive Firestore connection diagnostic
   */
  async runDiagnostic(): Promise<{
    connectionStatus: 'connected' | 'offline' | 'error';
    issues: string[];
    recommendations: string[];
    testResults: any[];
  }> {
    console.log('🔍 FIRESTORE CONNECTION DIAGNOSTIC');
    console.log('=' .repeat(50));
    
    const issues: string[] = [];
    const recommendations: string[] = [];
    const testResults: any[] = [];
    let connectionStatus: 'connected' | 'offline' | 'error' = 'error';

    try {
      // Test 1: Basic Firestore instance check
      console.log('📊 Test 1: Firestore Instance Check');
      if (!db) {
        issues.push('Firestore instance (db) is not initialized');
        recommendations.push('Check firebase configuration in src/config/firebase.ts');
        testResults.push({ test: 'Firestore Instance', status: 'FAILED', details: 'db is null/undefined' });
      } else {
        console.log('✅ Firestore instance exists');
        testResults.push({ test: 'Firestore Instance', status: 'PASSED', details: 'db instance available' });
      }

      // Test 2: Simple connection test
      console.log('\n📊 Test 2: Basic Connection Test');
      try {
        // Try to read a simple document with timeout
        const testPromise = getDocs(collection(db, 'reports'));
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Connection timeout')), 5000)
        );
        
        await Promise.race([testPromise, timeoutPromise]);
        
        console.log('✅ Firestore connection successful');
        connectionStatus = 'connected';
        testResults.push({ test: 'Basic Connection', status: 'PASSED', details: 'Successfully connected to Firestore' });
        
      } catch (connectionError: any) {
        console.log('❌ Firestore connection failed:', connectionError.message);
        
        if (connectionError.message.includes('timeout') || connectionError.message.includes('10 seconds')) {
          issues.push('Connection timeout - Firestore backend not reachable');
          recommendations.push('Check internet connection');
          recommendations.push('Verify Firestore project configuration');
          connectionStatus = 'offline';
        } else if (connectionError.code === 'permission-denied') {
          issues.push('Permission denied - Firestore security rules blocking access');
          recommendations.push('Check Firestore security rules');
          recommendations.push('Ensure proper authentication');
        } else {
          issues.push(`Connection error: ${connectionError.message}`);
          recommendations.push('Check Firestore configuration');
        }
        
        testResults.push({ 
          test: 'Basic Connection', 
          status: 'FAILED', 
          details: connectionError.message 
        });
      }

      // Test 3: Check specific collections
      console.log('\n📊 Test 3: Collection Access Test');
      const collections = ['reports', 'departments', 'fieldWorkers'];
      
      for (const collectionName of collections) {
        try {
          console.log(`🔄 Testing collection: ${collectionName}`);
          const snapshot = await getDocs(collection(db, collectionName));
          const count = snapshot.size;
          
          console.log(`✅ Collection "${collectionName}": ${count} documents`);
          testResults.push({ 
            test: `Collection ${collectionName}`, 
            status: 'PASSED', 
            details: `${count} documents found` 
          });
          
          if (count === 0) {
            issues.push(`Collection "${collectionName}" exists but is empty`);
            recommendations.push(`Add test data to "${collectionName}" collection`);
          }
          
        } catch (collectionError: any) {
          console.log(`❌ Collection "${collectionName}" error:`, collectionError.message);
          issues.push(`Cannot access collection "${collectionName}": ${collectionError.message}`);
          testResults.push({ 
            test: `Collection ${collectionName}`, 
            status: 'FAILED', 
            details: collectionError.message 
          });
        }
      }

      // Test 4: Firebase configuration check
      console.log('\n📊 Test 4: Firebase Configuration Check');
      try {
        // Check if firebase config exists
        const { firebase } = await import('../config/firebase');
        if (firebase) {
          console.log('✅ Firebase configuration loaded');
          testResults.push({ test: 'Firebase Config', status: 'PASSED', details: 'Configuration loaded' });
        } else {
          issues.push('Firebase configuration not found');
          recommendations.push('Check src/config/firebase.ts file');
          testResults.push({ test: 'Firebase Config', status: 'FAILED', details: 'Config not found' });
        }
      } catch (configError: any) {
        console.log('❌ Firebase configuration error:', configError.message);
        issues.push(`Firebase configuration error: ${configError.message}`);
        recommendations.push('Check firebase configuration file');
        testResults.push({ test: 'Firebase Config', status: 'FAILED', details: configError.message });
      }

    } catch (overallError: any) {
      console.error('❌ Diagnostic failed:', overallError);
      issues.push(`Diagnostic execution error: ${overallError.message}`);
    }

    // Generate summary
    console.log('\n🎯 DIAGNOSTIC SUMMARY');
    console.log('=' .repeat(30));
    console.log(`Connection Status: ${connectionStatus.toUpperCase()}`);
    console.log(`Issues Found: ${issues.length}`);
    console.log(`Recommendations: ${recommendations.length}`);

    if (issues.length > 0) {
      console.log('\n⚠️ ISSUES DETECTED:');
      issues.forEach((issue, index) => console.log(`${index + 1}. ${issue}`));
    }

    if (recommendations.length > 0) {
      console.log('\n💡 RECOMMENDATIONS:');
      recommendations.forEach((rec, index) => console.log(`${index + 1}. ${rec}`));
    }

    return {
      connectionStatus,
      issues,
      recommendations,
      testResults,
    };
  }

  /**
   * Quick connection test
   */
  async quickConnectionTest(): Promise<boolean> {
    console.log('⚡ QUICK FIRESTORE CONNECTION TEST');
    console.log('-'.repeat(40));
    
    try {
      const testPromise = getDocs(collection(db, 'reports'));
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('timeout')), 3000)
      );
      
      await Promise.race([testPromise, timeoutPromise]);
      console.log('✅ Firestore connection: OK');
      return true;
      
    } catch (error: any) {
      console.log('❌ Firestore connection: FAILED');
      console.log(`Error: ${error.message}`);
      return false;
    }
  }

  /**
   * Test with sample data creation
   */
  async testWithSampleData(): Promise<void> {
    console.log('🧪 TESTING WITH SAMPLE DATA CREATION');
    console.log('-'.repeat(40));
    
    try {
      // This would require write permissions
      console.log('ℹ️ Sample data test requires write permissions');
      console.log('ℹ️ Check if you can write to Firestore collections');
      
      // For now, just test read access
      const snapshot = await getDocs(collection(db, 'reports'));
      console.log(`📊 Current reports in Firestore: ${snapshot.size}`);
      
      if (snapshot.size === 0) {
        console.log('⚠️ No reports found in Firestore');
        console.log('💡 You may need to add test data to see results');
      }
      
    } catch (error: any) {
      console.error('❌ Sample data test failed:', error.message);
    }
  }

  /**
   * Generate troubleshooting guide
   */
  generateTroubleshootingGuide(): string[] {
    return [
      '🔧 FIRESTORE CONNECTION TROUBLESHOOTING GUIDE',
      '=' .repeat(50),
      '',
      '1. CHECK INTERNET CONNECTION:',
      '   - Ensure device has stable internet connection',
      '   - Try accessing other online services',
      '   - Check if firewall is blocking Firebase',
      '',
      '2. VERIFY FIREBASE CONFIGURATION:',
      '   - Check src/config/firebase.ts file exists',
      '   - Verify Firebase project credentials are correct',
      '   - Ensure Firestore is enabled in Firebase console',
      '',
      '3. CHECK FIRESTORE SECURITY RULES:',
      '   - Go to Firebase Console > Firestore > Rules',
      '   - Ensure rules allow read access',
      '   - For testing, you can use: allow read, write: if true;',
      '',
      '4. VERIFY PROJECT SETUP:',
      '   - Check if Firebase project exists',
      '   - Ensure Firestore database is created',
      '   - Verify project ID matches configuration',
      '',
      '5. TEST DATA:',
      '   - Add sample documents to "reports" collection',
      '   - Verify collections exist in Firebase console',
      '   - Check document structure matches expected format',
      '',
      '6. NETWORK ISSUES:',
      '   - Try different network connection',
      '   - Check if corporate firewall blocks Firebase',
      '   - Test from different device/location',
      '',
      '7. REACT NATIVE SPECIFIC:',
      '   - Ensure Firebase SDK is properly installed',
      '   - Check if metro bundler is running',
      '   - Verify platform-specific configurations',
    ];
  }
}

// Export singleton instance
export const firestoreConnectionDiagnostic = new FirestoreConnectionDiagnostic();
export default firestoreConnectionDiagnostic;
