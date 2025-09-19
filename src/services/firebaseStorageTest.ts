/**
 * Firebase Storage Test - Immediate Diagnostic
 * Run this to test Firebase Storage directly
 */

import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../config/firebase';
import { auth } from '../config/firebase';

class FirebaseStorageTest {
  async testFirebaseStorage(): Promise<void> {
    console.log('🔥 FIREBASE STORAGE TEST STARTING...');
    console.log('=====================================');

    // Test 1: Check if storage is initialized
    console.log('📋 Test 1: Storage Initialization');
    try {
      console.log('Storage object:', !!storage);
      console.log('Storage app:', storage.app.name);
      console.log('✅ Storage is initialized');
    } catch (error) {
      console.error('❌ Storage initialization failed:', error);
      return;
    }

    // Test 2: Check authentication
    console.log('\n📋 Test 2: Authentication Status');
    try {
      const user = auth.currentUser;
      console.log('Current user:', user ? user.uid : 'No user');
      console.log('Auth state:', user ? 'Authenticated' : 'Not authenticated');
      
      if (!user) {
        console.log('⚠️ Warning: No authenticated user - this might cause upload issues');
      } else {
        console.log('✅ User is authenticated');
      }
    } catch (error) {
      console.error('❌ Auth check failed:', error);
    }

    // Test 3: Test simple upload
    console.log('\n📋 Test 3: Simple Upload Test');
    try {
      // Create a tiny test image (1x1 pixel PNG)
      const testImageData = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
      
      // Convert to blob
      const response = await fetch(testImageData);
      const blob = await response.blob();
      console.log('Test blob created:', { size: blob.size, type: blob.type });

      // Create storage reference
      const fileName = `test_${Date.now()}.png`;
      const storageRef = ref(storage, `images/${fileName}`);
      console.log('Storage reference created:', storageRef.fullPath);

      // Upload
      console.log('Starting upload...');
      const uploadResult = await uploadBytes(storageRef, blob);
      console.log('Upload completed:', uploadResult.metadata.name);

      // Get download URL
      console.log('Getting download URL...');
      const downloadURL = await getDownloadURL(uploadResult.ref);
      console.log('✅ Upload successful!');
      console.log('Download URL:', downloadURL);

      return;
    } catch (error) {
      console.error('❌ Upload test failed:', error);
      console.error('Error details:', {
        code: (error as any)?.code,
        message: (error as any)?.message,
        serverResponse: (error as any)?.serverResponse
      });
    }

    // Test 4: Check storage rules (indirect)
    console.log('\n📋 Test 4: Storage Rules Check');
    console.log('⚠️ Cannot directly check rules from client');
    console.log('💡 If upload failed above, check Firebase Console > Storage > Rules');
    console.log('💡 Ensure rules allow authenticated uploads or set to allow all for testing');

    console.log('\n🔧 RECOMMENDED ACTIONS:');
    console.log('1. Check Firebase Console > Storage > Rules');
    console.log('2. Ensure Storage is enabled in Firebase project');
    console.log('3. Check if user is authenticated');
    console.log('4. Verify internet connection');
    console.log('5. Check Firebase project quotas');
  }

  async quickStorageTest(): Promise<boolean> {
    try {
      console.log('⚡ Quick Firebase Storage Test...');
      
      const testImageData = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
      const response = await fetch(testImageData);
      const blob = await response.blob();
      
      const fileName = `quicktest_${Date.now()}.png`;
      const storageRef = ref(storage, `images/${fileName}`);
      
      const uploadResult = await uploadBytes(storageRef, blob);
      const downloadURL = await getDownloadURL(uploadResult.ref);
      
      console.log('✅ Quick test passed:', downloadURL);
      return true;
    } catch (error) {
      console.log('❌ Quick test failed:', (error as any)?.message);
      return false;
    }
  }

  async diagnoseStorageIssue(): Promise<string[]> {
    const issues: string[] = [];

    try {
      // Check storage initialization
      if (!storage) {
        issues.push('Firebase Storage not initialized');
      }

      // Check authentication
      if (!auth.currentUser) {
        issues.push('User not authenticated - Storage rules might require authentication');
      }

      // Try quick upload
      const uploadWorking = await this.quickStorageTest();
      if (!uploadWorking) {
        issues.push('Firebase Storage upload failing - check rules and configuration');
      }

      return issues;
    } catch (error) {
      issues.push(`Storage diagnostic failed: ${(error as any)?.message}`);
      return issues;
    }
  }
}

export const firebaseStorageTest = new FirebaseStorageTest();
export default FirebaseStorageTest;

/**
 * USAGE:
 * 
 * // Run full test
 * import { firebaseStorageTest } from './firebaseStorageTest';
 * await firebaseStorageTest.testFirebaseStorage();
 * 
 * // Quick test
 * const isWorking = await firebaseStorageTest.quickStorageTest();
 * 
 * // Diagnose issues
 * const issues = await firebaseStorageTest.diagnoseStorageIssue();
 * console.log('Issues found:', issues);
 */
